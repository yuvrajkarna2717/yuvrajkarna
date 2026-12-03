import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import policy from "../content/wakeearly-privacy.json";
import { CONTACT } from "../lib/contact";
import WakeEarlyPrivacy from "./WakeEarlyPrivacy";

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/wakeearly/privacy"]}>
      <Routes>
        <Route path="/wakeearly/privacy" element={<WakeEarlyPrivacy />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("WakeEarly privacy page", () => {
  it("names the app, its package, the version it covers and the date", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy Policy" })
    ).toBeInTheDocument();
    expect(screen.getByText("com.yuvrajkarna.wakeearly")).toBeInTheDocument();
    expect(screen.getByText("Version 0.3.0 and later")).toBeInTheDocument();
    expect(screen.getByText(policy.lastUpdated)).toBeInTheDocument();
  });

  it("states the central facts plainly", () => {
    renderPage();
    const glance = screen
      .getByRole("heading", { name: "At a glance" })
      .closest("section") as HTMLElement;
    expect(glance).toHaveTextContent(/collects no personal data/i);
    expect(glance).toHaveTextContent(
      /does not have the Android internet permission/i
    );
    expect(glance).toHaveTextContent(/never saved, recorded or sent/i);
    expect(glance).toHaveTextContent(
      /no account, no advertising, no analytics and no crash reporting/i
    );
  });

  it("lists every permission the app declares, and says what the app does not ask for", () => {
    renderPage();
    const table = screen.getByRole("table");
    const names = within(table)
      .getAllByRole("rowheader")
      .map(r => r.textContent ?? "");
    for (const expected of [
      "Camera",
      "Notifications",
      "Exact alarms",
      "Full-screen alerts",
      "Run at startup",
      "Foreground service and media playback",
      "wake lock",
      "Vibration",
      "View network connections",
    ]) {
      expect(names.some(n => n.includes(expected))).toBe(true);
    }
    expect(
      screen.getByText(
        /does not ask for internet, location, contacts, microphone/i
      )
    ).toBeInTheDocument();
  });

  it("uses the contact email from the site's single source of truth", () => {
    renderPage();
    expect(policy.email).toBe(CONTACT.email);
    const mailLinks = screen
      .getAllByRole("link")
      .filter(a => a.getAttribute("href")?.startsWith("mailto:"));
    expect(mailLinks.length).toBeGreaterThanOrEqual(2);
    for (const a of mailLinks) {
      expect(a).toHaveAttribute("href", `mailto:${CONTACT.email}`);
      expect(a).toHaveTextContent(CONTACT.email);
    }
    expect(document.body.innerHTML).not.toContain("{{");
  });

  it("opens outside links safely in a new tab", () => {
    renderPage();
    const google = screen.getByRole("link", {
      name: "Google's Privacy Policy",
    });
    expect(google).toHaveAttribute(
      "href",
      "https://policies.google.com/privacy"
    );
    expect(google).toHaveAttribute("target", "_blank");
    expect(google).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("gives every section an anchor, and the contents list points at each one", () => {
    renderPage();
    const ids = policy.sections.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const contents = within(
      screen.getByRole("navigation", { name: "Contents" })
    );
    for (const s of policy.sections) {
      expect(contents.getByRole("link", { name: s.heading })).toHaveAttribute(
        "href",
        `#${s.id}`
      );
      expect(document.getElementById(s.id)).not.toBeNull();
    }
  });

  it("sets the page title and canonical URL for the route", () => {
    renderPage();
    expect(document.title).toBe("WakeEarly Privacy Policy | Yuvraj Karna");
    expect(
      document.head.querySelector('link[rel="canonical"]')
    ).toHaveAttribute(
      "href",
      "https://yuvrajkarna.pages.dev/wakeearly/privacy"
    );
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
      "content",
      "index, follow"
    );
  });
});
