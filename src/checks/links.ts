import type { Check } from "../types.js";
import { finding, htmlPages } from "./helpers.js";

export const linkChecks: Check[] = [
  {
    id: "links.broken-internal",
    run(ctx) {
      const out = [];
      for (const p of htmlPages(ctx)) {
        const broken = p.internalLinks.filter((l) => {
          const s = ctx.linkStatus[l];
          return s !== undefined && (s === 0 || s >= 400);
        });
        if (!broken.length) continue;
        out.push(
          finding(
            "links.broken-internal",
            "high",
            p.url,
            `${broken.length} internal link${broken.length > 1 ? "s" : ""} return 4xx/5xx, e.g. ${broken[0]} (${ctx.linkStatus[broken[0]]})`,
            {
              kind: "links",
              recipe: "Update each link to the live URL, or remove it. If the target moved, add a 301 as well so external links keep working.",
              safe: true,
            },
            "Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)",
            { broken: broken.slice(0, 20).map((l) => ({ url: l, status: ctx.linkStatus[l] })) },
          ),
        );
      }
      return out;
    },
  },
];
