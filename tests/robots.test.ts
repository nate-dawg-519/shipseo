import { describe, expect, it } from "vitest";
import { isAllowed, isFullyBlocked, parseRobots } from "../src/robots.js";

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
