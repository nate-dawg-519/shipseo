import type { Check } from "../types.js";
import { finding, pageFinding, htmlPages, trimUrl } from "./helpers.js";

export const canonicalChecks: Check[] = [
  {
    id: "canonical.missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => !p.canonical)
        .map((p) =>
          pageFinding(
            p,
            "canonical.missing",
            "medium",
            "No rel=canonical link",
            { kind: "metadata", recipe: `Add <link rel="canonical" href="${p.url}"> (absolute, self-referencing).`, safe: true },
            "Re-crawl: canonical present and absolute",
          ),
        );
    },
  },
  {
    id: "canonical.relative",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.canonicalRaw && !/^https?:\/\//i.test(p.canonicalRaw))
        .map((p) =>
          pageFinding(
            p,
            "canonical.relative",
            "low",
            `Canonical is not absolute: ${p.canonicalRaw}`,
            { kind: "metadata", recipe: "Use the full absolute URL including scheme and host.", safe: true },
            "Re-crawl: canonical starts with https://",
          ),
        );
    },
  },
  {
    id: "canonical.mismatch",
    run(ctx) {
      const pages = htmlPages(ctx);
      const byUrl = new Map(pages.map((p) => [trimUrl(p.url), p]));
      const out = [];
      for (const p of pages) {
        if (!p.canonical) continue;
        if (trimUrl(p.canonical) === trimUrl(p.url)) continue;
        const target = byUrl.get(trimUrl(p.canonical));
        const targetStatus = ctx.linkStatus[p.canonical] ?? ctx.linkStatus[p.canonical.replace(/\/$/, "")];
        let problem: string | null = null;
        if (target && target.canonical && trimUrl(target.canonical) === trimUrl(p.url)) {
          problem = `Canonical points to ${p.canonical}, which canonicals back to this page (loop)`;
        } else if (targetStatus !== undefined && targetStatus !== 200) {
          problem = `Canonical points to ${p.canonical}, which returns ${targetStatus}`;
        } else if (p.inSitemap) {
          problem = `Page is in the sitemap but canonicals to ${p.canonical}`;
        }
        if (!problem) continue;
        out.push(
          pageFinding(
            p,
            "canonical.mismatch",
            "high",
            problem,
            {
              kind: "metadata",
              recipe: "Decide which URL is the real one. Make it self-canonical and 200, and make the other redirect to it or canonical to it (not both directions). Remove non-canonical URLs from the sitemap.",
              safe: false,
            },
            "Re-crawl: canonical target returns 200, self-canonicals, and sitemap only lists canonical URLs",
            { canonical: p.canonical, targetStatus: targetStatus ?? null, inSitemap: p.inSitemap },
          ),
        );
      }
      return out;
    },
  },
];
