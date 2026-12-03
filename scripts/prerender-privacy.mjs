// Writes dist/wakeearly/privacy.html: the built index.html with the WakeEarly
// privacy policy text already in the page.
//
// The site is a client-rendered React app, so without this a crawler or
// reviewer that doesn't run JavaScript (Play Console's policy check, link
// previews, text browsers) would get an empty page at /wakeearly/privacy.
// With it they get the full text, and visitors with JavaScript get the normal
// React page, which replaces this content as soon as the app starts.
//
// Both come from src/content/wakeearly-privacy.json, so they cannot disagree.
// Cloudflare Pages serves dist/wakeearly/privacy.html at /wakeearly/privacy.
// Run after `vite build` (see the "build" script in package.json).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SITE_URL = "https://yuvrajkarna.pages.dev";
export const PAGE_PATH = "/wakeearly/privacy";

const escapeHtml = s =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** `{{email}}` placeholders and `[label](url)` links, the same as the React page. */
function inline(raw, email) {
  const text = raw.replace(/\{\{email\}\}/g, email);
  let out = "";
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    out += escapeHtml(text.slice(last, m.index));
    const ext = m[2].startsWith("https://")
      ? ' target="_blank" rel="noopener noreferrer"'
      : "";
    out += `<a href="${escapeHtml(m[2])}"${ext}>${escapeHtml(m[1])}</a>`;
    last = m.index + m[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

function blockHtml(block, email) {
  switch (block.type) {
    case "p":
      return `<p>${inline(block.text, email)}</p>`;
    case "ul":
      return `<ul>${block.items.map(i => `<li>${inline(i, email)}</li>`).join("")}</ul>`;
    case "table":
      return (
        `<table><thead><tr>${block.columns.map(c => `<th scope="col">${escapeHtml(c)}</th>`).join("")}</tr></thead>` +
        `<tbody>${block.rows
          .map(
            ([name, ...cells]) =>
              `<tr><th scope="row">${escapeHtml(name)}</th>${cells.map(c => `<td>${inline(c, email)}</td>`).join("")}</tr>`
          )
          .join("")}</tbody></table>`
      );
    default:
      throw new Error(`Unknown block type "${block.type}"`);
  }
}

/** The policy as plain semantic HTML, with a few lines of CSS so it reads well before the app starts. */
export function renderPolicyHtml(policy) {
  const a = policy.app;
  const style = `<style>
#prerendered{max-width:48rem;margin:0 auto;padding:2rem 1.5rem 4rem;font:16px/1.65 system-ui,sans-serif;color:#111}
html.dark #prerendered{color:#f3f4f6}
#prerendered h1{font-size:1.9rem;margin:0 0 .5rem}
#prerendered h2{font-size:1.25rem;margin:2.2rem 0 .75rem}
#prerendered ul{list-style:disc;padding-left:1.5rem}
#prerendered li{margin:.4rem 0}
#prerendered table{border-collapse:collapse;width:100%;font-size:.9rem}
#prerendered th,#prerendered td{border:1px solid #9ca3af66;padding:.5rem .75rem;text-align:left;vertical-align:top}
#prerendered a{color:inherit;text-decoration:underline}
</style>`;
  return (
    `${style}<main id="prerendered"><h1>${escapeHtml(policy.title)}</h1>` +
    `<p>${escapeHtml(a.name)} for ${escapeHtml(a.platform)} · Package name: ${escapeHtml(a.packageName)} · ${escapeHtml(a.appliesTo)} · Last updated: ${escapeHtml(policy.lastUpdated)}</p>` +
    `<p>${escapeHtml(policy.intro)}</p>` +
    `<h2>At a glance</h2><ul>${policy.summary.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>` +
    policy.sections
      .map(
        s =>
          `<section id="${escapeHtml(s.id)}"><h2>${escapeHtml(s.heading)}</h2>${s.blocks.map(b => blockHtml(b, policy.email)).join("")}</section>`
      )
      .join("") +
    `</main>`
  );
}

/** Replaces the content of one `<meta ... content="...">` tag, matched by its name or property. */
function setMeta(html, attr, key, value) {
  const re = new RegExp(
    `(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`,
    "s"
  );
  if (!re.test(html))
    throw new Error(`index.html has no <meta ${attr}="${key}"> to update`);
  return html.replace(re, `$1${escapeHtml(value)}$2`);
}

/** The built index.html template with this page's title, description, canonical URL and text. */
export function buildPrivacyPage(template, policy) {
  const title = `${policy.title} | Yuvraj Karna`;
  const url = `${SITE_URL}${PAGE_PATH}`;
  if (!template.includes('<div id="root"></div>'))
    throw new Error('index.html has no empty <div id="root"></div>');
  let html = template.replace(
    '<div id="root"></div>',
    () => `<div id="root">${renderPolicyHtml(policy)}</div>`
  );
  html = html.replace(
    /<title>[^<]*<\/title>/,
    () => `<title>${escapeHtml(title)}</title>`
  );
  for (const [attr, key, value] of [
    ["name", "title", title],
    ["name", "description", policy.description],
    ["property", "og:url", url],
    ["property", "og:title", title],
    ["property", "og:description", policy.description],
    ["property", "twitter:url", url],
    ["property", "twitter:title", title],
    ["property", "twitter:description", policy.description],
  ]) {
    html = setMeta(html, attr, key, value);
  }
  return html.replace(
    "</head>",
    () => `    <link rel="canonical" href="${url}" />\n  </head>`
  );
}

async function main() {
  const dist = join(root, "dist");
  const template = await readFile(join(dist, "index.html"), "utf8");
  const policy = JSON.parse(
    await readFile(
      join(root, "src", "content", "wakeearly-privacy.json"),
      "utf8"
    )
  );
  const out = join(dist, "wakeearly", "privacy.html");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, buildPrivacyPage(template, policy), "utf8");
  console.log(`prerendered ${PAGE_PATH} -> ${out.replace(root + "/", "")}`);
}

// Run only when executed directly, so tests can import the functions.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
