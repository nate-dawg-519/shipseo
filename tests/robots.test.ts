import { describe, expect, it } from "vitest";
import { decidingRule, isAllowed, isFullyBlocked, matchesPattern, parseRobots } from "../src/robots.js";

const RAW = `
# comment
User-agent: Googlebot
Allow: /
Disallow: /admin/
Disallow: /search
Disallow: /*?s=

User-agent: *
Disallow: /private/
Allow: /private/public-bit/

User-agent: GPTBot
User-agent: ClaudeBot
Disallow: /

Sitemap: https://example.com/sitemap.xml
Sitemap: https://example.com/news-sitemap.xml
`;

describe("robots.txt", () => {
  const r = parseRobots(RAW, 200);

  it("parses groups and sitemaps", () => {
    expect(r.groups).toHaveLength(3);
    expect(r.sitemaps).toHaveLength(2);
    expect(r.groups[2].userAgents).toEqual(["gptbot", "claudebot"]);
  });

  it("applies the most specific group and longest match", () => {
    expect(isAllowed(r, "https://example.com/admin/x", "googlebot")).toBe(false);
    expect(isAllowed(r, "https://example.com/search", "googlebot")).toBe(false);
    expect(isAllowed(r, "https://example.com/blog/?s=term", "googlebot")).toBe(false);
    expect(isAllowed(r, "https://example.com/blog/", "googlebot")).toBe(true);
    expect(isAllowed(r, "https://example.com/private/x", "googlebot")).toBe(true);
    expect(isAllowed(r, "https://example.com/private/x", "bingbot")).toBe(false);
    expect(isAllowed(r, "https://example.com/private/public-bit/x", "bingbot")).toBe(true);
  });

  it("detects fully blocked agents", () => {
    expect(isFullyBlocked(r, "GPTBot")).toBe(true);
    expect(isFullyBlocked(r, "ClaudeBot")).toBe(true);
    expect(isFullyBlocked(r, "PerplexityBot")).toBe(false);
    expect(isFullyBlocked(r, "Googlebot")).toBe(false);
  });

  it("treats a missing file as allow-all", () => {
    const none = parseRobots("", 404);
    expect(none.found).toBe(false);
    expect(isAllowed(none, "https://example.com/anything")).toBe(true);
    expect(isFullyBlocked(none, "GPTBot")).toBe(false);
  });
});

describe("several groups for one user agent", () => {
  // Cloudflare puts its own "User-agent: *" group above whatever the site wrote.
  const split = parseRobots("User-agent: *\nContent-Signal: search=yes\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /private/\n\nUser-agent: gptbot\nDisallow: /x\n", 200);

  it("reads every one of them", () => {
    expect(isAllowed(split, "https://example.com/private/a", "googlebot")).toBe(false);
    expect(isAllowed(split, "https://example.com/open", "googlebot")).toBe(true);
    expect(decidingRule(split, "https://example.com/private/a")).toEqual({ allow: false, rule: "/private/" });
    expect(isFullyBlocked(split, "GPTBot")).toBe(true);
  });

  it("sees a whole-site block in the second group, for a site and for ShipSEO", () => {
    const r = parseRobots("User-agent: *\nCrawl-delay: 1\n\nUser-agent: *\nDisallow: /\n", 200);
    for (const ua of ["googlebot", "shipseo"]) expect(isAllowed(r, "https://example.com/", ua), ua).toBe(false);
  });

  it("still lets a named group replace the * groups, and ignores an empty name", () => {
    const r = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /admin/\n\nUser-agent:\nDisallow: /blog/\n", 200);
    expect(isAllowed(r, "https://example.com/blog/", "googlebot")).toBe(true);
    expect(isAllowed(r, "https://example.com/admin/", "googlebot")).toBe(false);
  });
});

describe("matchesPattern", () => {
  it("agrees with a plain regular expression on every small pattern and path", () => {
    const words = (letters: string, max: number): string[] => (max === 0 ? [""] : words(letters, max - 1).flatMap((w) => (w.length === max - 1 ? [w, ...[...letters].map((c) => w + c)] : [w])));
    const paths = words("ab", 5).map((p) => "/" + p);
    let bad = 0;
    for (const body of words("ab*", 5)) {
      for (const pattern of ["/" + body, "/" + body + "$", "*" + body, "*" + body + "$"]) {
        const re = new RegExp("^" + pattern.replace(/\*+/g, ".*"));
        for (const p of paths) if (matchesPattern(pattern, p) !== re.test(p)) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it("answers a pattern full of stars at once", () => {
    const started = Date.now();
    expect(matchesPattern("/" + "*a".repeat(40) + "*b", "/" + "a".repeat(5000))).toBe(false);
    expect(Date.now() - started).toBeLessThan(500);
  });
});
