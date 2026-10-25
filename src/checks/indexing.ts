import { decidingRule } from "../robots.js";
import type { Check } from "../types.js";
import { finding, hasNoindex, htmlPages, isPagination, pageFinding, trimUrl } from "./helpers.js";

export const indexingChecks: Check[] = [
  {
    id: "robots.noindex-in-sitemap",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.inSitemap && hasNoindex(p))
        .map((p) =>
          pageFinding(
            p,
            "robots.noindex-in-sitemap",
            "critical",
            `Listed in the sitemap but carries noindex (${p.robotsMeta ?? p.xRobotsTag})`,
            {
              kind: "robots",
              recipe: "If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both.",
              safe: false,
            },
            "Re-crawl: page is either indexable or absent from the sitemap",
            { robotsMeta: p.robotsMeta, xRobotsTag: p.xRobotsTag },
          ),
        );
    },
  },
  {
    id: "robots.blocked-in-sitemap",
    run(ctx) {
      if (!ctx.robots.found) return [];
      // One finding per Disallow rule, not per URL: a single rule can cover thousands of sitemap entries.
      const byRule = new Map<string, string[]>();
      for (const u of ctx.sitemap.urls) {
        const d = decidingRule(ctx.robots, u, "googlebot");
        if (!d || d.allow) continue;
        const arr = byRule.get(d.rule) ?? [];
        arr.push(u);
        byRule.set(d.rule, arr);
      }
      return [...byRule.entries()].map(([rule, urls]) => {
        const sorted = [...urls].sort();
        return finding(
          "robots.blocked-in-sitemap",
          "critical",
          sorted[0],
          `${urls.length} sitemap URL${urls.length === 1 ? " is" : "s are"} disallowed for Googlebot by "Disallow: ${rule}", e.g. ${sorted.slice(0, 3).join(", ")}`,
          { kind: "robots", recipe: `Either remove or narrow "Disallow: ${rule}" in robots.txt, or stop listing those URLs in the sitemap. Google cannot index pages it may not crawl.`, safe: false },
          "Re-crawl: no sitemap URL is disallowed by robots.txt",
          { rule, count: urls.length, urls: sorted.slice(0, 50) },
        );
      });
    },
  },
  {
    id: "robots.no-sitemap-directive",
    run(ctx) {
      if (!ctx.robots.found || ctx.robots.sitemaps.length) return [];
      const sm = ctx.sitemap.source ?? new URL("/sitemap.xml", ctx.origin).toString();
      return [
        finding(
          "robots.no-sitemap-directive",
          "low",
          new URL("/robots.txt", ctx.origin).toString(),
          "robots.txt has no Sitemap: line",
          { kind: "robots", recipe: `Append "Sitemap: ${sm}" to robots.txt.`, safe: true },
          "Re-crawl: robots.txt contains a Sitemap: line pointing at a valid sitemap",
        ),
      ];
    },
  },
  {
    id: "robots.sitemap-404",
    run(ctx) {
      return ctx.robots.sitemaps
        .filter((u) => ctx.sitemap.statuses[u] !== undefined && ctx.sitemap.statuses[u] !== 200)
        .map((u) =>
          finding(
            "robots.sitemap-404",
            "medium",
            new URL("/robots.txt", ctx.origin).toString(),
            `robots.txt declares Sitemap: ${u}, which returns ${ctx.sitemap.statuses[u] || "no response"}`,
            { kind: "robots", recipe: "Fix the Sitemap: line to point at the sitemap that exists, or publish the sitemap at the declared URL.", safe: true },
            "Re-crawl: every Sitemap: URL in robots.txt returns 200",
            { sitemap: u, status: ctx.sitemap.statuses[u] },
          ),
        );
    },
  },
  {
    id: "sitemap.missing",
    run(ctx) {
      if (ctx.sitemap.found) return [];
      return [
        finding(
          "sitemap.missing",
          "high",
          new URL("/sitemap.xml", ctx.origin).toString(),
          `No sitemap found. Tried: ${ctx.sitemap.urlsTried.join(", ")}`,
          {
            kind: "sitemap",
            recipe: "Generate an XML sitemap listing every indexable 200 URL with its canonical form, serve it at /sitemap.xml and reference it from robots.txt.",
            safe: true,
          },
          "Re-crawl: sitemap found, valid XML, lists the crawled pages",
        ),
      ];
    },
  },
  {
    id: "sitemap.invalid",
    run(ctx) {
      if (!ctx.sitemap.found || ctx.sitemap.valid) return [];
      return [
        finding(
          "sitemap.invalid",
          "high",
          ctx.sitemap.source!,
          `Sitemap is not valid: ${ctx.sitemap.error}`,
          { kind: "sitemap", recipe: "Serve well-formed XML with a <urlset> or <sitemapindex> root and one <loc> per URL.", safe: true },
          "Re-crawl: sitemap parses and yields URLs",
        ),
      ];
    },
  },
  {
    id: "sitemap.no-lastmod",
    run(ctx) {
      if (!ctx.sitemap.valid || ctx.sitemap.urlCount === 0 || ctx.sitemap.lastmodCount > 0) return [];
      return [
        finding(
          "sitemap.no-lastmod",
          "low",
          ctx.sitemap.source!,
          `Sitemap lists ${ctx.sitemap.urlCount} URLs with no <lastmod> on any of them`,
          {
            kind: "sitemap",
            recipe: "Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.",
            safe: true,
          },
          "Re-crawl: sitemap entries carry <lastmod>",
          { urlCount: ctx.sitemap.urlCount },
        ),
      ];
    },
  },
  {
    id: "sitemap.orphan",
    run(ctx) {
      if (!ctx.sitemap.valid) return [];
      const set = new Set(ctx.sitemap.urls.map(trimUrl));
      return htmlPages(ctx)
        .filter(
          (p) =>
            !set.has(trimUrl(p.url)) &&
            !hasNoindex(p) &&
            !isPagination(p.url) &&
            (!p.canonical || trimUrl(p.canonical) === trimUrl(p.url)),
        )
        .map((p) =>
          pageFinding(
            p,
            "sitemap.orphan",
            "low",
            "Indexable page reachable by crawl but not listed in the sitemap",
            { kind: "sitemap", recipe: "Add the URL to the sitemap, or noindex it if it should not rank.", safe: true },
            "Re-crawl: URL appears in the sitemap",
          ),
        );
    },
  },
];
