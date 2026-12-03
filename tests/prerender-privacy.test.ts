import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error -- plain ESM build script without type declarations
import {
  buildPrivacyPage,
  renderPolicyHtml,
} from "../scripts/prerender-privacy.mjs";
import policy from "../src/content/wakeearly-privacy.json";

const template = readFileSync(join(__dirname, "..", "index.html"), "utf8");

describe("privacy page pre-render", () => {
  it("puts the whole policy into the page's HTML, readable without JavaScript", () => {
    const html: string = buildPrivacyPage(template, policy);
    const root = html.slice(
      html.indexOf('<div id="root">'),
      html.indexOf("</body>")
    );
    for (const s of policy.sections)
      expect(root).toContain(`<h2>${s.heading}</h2>`);
    for (const line of policy.summary) expect(root).toContain(line);
    expect(root).toContain("com.yuvrajkarna.wakeearly");
    expect(root).toContain(policy.lastUpdated);
    expect(root).toContain(
      `<a href="mailto:${policy.email}">${policy.email}</a>`
    );
    expect(root).toContain(
      '<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">'
    );
    expect(root).not.toContain("{{");
  });

  it("renders every table row, bullet and paragraph from the data", () => {
    const body: string = renderPolicyHtml(policy);
    for (const section of policy.sections) {
      for (const block of section.blocks) {
        if (block.type === "table") {
          for (const row of block.rows ?? [])
            expect(body).toContain(
              `<th scope="row">${row[0].replace(/&/g, "&amp;")}</th>`
            );
        }
        if (block.type === "ul")
          expect(body.match(/<li>/g)!.length).toBeGreaterThanOrEqual(
            block.items!.length
          );
      }
    }
    // Quotes in the data become entities, so the HTML stays valid.
    expect(body).not.toMatch(/>[^<]*"[^<]*</);
  });

  it("gives the page its own title, description and canonical URL", () => {
    const html: string = buildPrivacyPage(template, policy);
    expect(html).toContain(
      "<title>WakeEarly Privacy Policy | Yuvraj Karna</title>"
    );
    // The template writes some tags over several lines, so match on whitespace, not on exact text.
    const tag = (attr: string, key: string) =>
      html.match(
        new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`)
      )?.[1];
    expect(tag("name", "description")).toBe(policy.description);
    expect(tag("property", "og:description")).toBe(policy.description);
    expect(tag("property", "twitter:title")).toBe(
      "WakeEarly Privacy Policy | Yuvraj Karna"
    );
    expect(html).toMatch(
      /<meta\s+property="og:url"\s+content="https:\/\/yuvrajkarna\.pages\.dev\/wakeearly\/privacy"/
    );
    expect(html).toContain(
      '<link rel="canonical" href="https://yuvrajkarna.pages.dev/wakeearly/privacy" />'
    );
    // The home page's own description must be gone from this page.
    expect(html).not.toContain(
      "Software Engineer and Full Stack Developer specializing"
    );
  });

  it("escapes text, so data can never inject markup", () => {
    const evil = {
      ...policy,
      title: 'A <b>&"x"',
      summary: ["<script>alert(1)</script>"],
    };
    const html: string = renderPolicyHtml(evil);
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("A &lt;b&gt;&amp;&quot;x&quot;");
  });

  it("fails loudly when index.html changes shape, instead of writing a broken page", () => {
    expect(() =>
      buildPrivacyPage(
        template.replace('<div id="root"></div>', '<div id="app"></div>'),
        policy
      )
    ).toThrow(/no empty <div id="root">/);
    expect(() =>
      buildPrivacyPage(
        template.replace('property="og:url"', 'property="og:link"'),
        policy
      )
    ).toThrow(/og:url/);
  });
});
