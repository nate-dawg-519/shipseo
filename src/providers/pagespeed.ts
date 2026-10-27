import type { Finding } from "../types.js";
import { finding } from "../checks/helpers.js";
import { baseUrl, keyPages, type DeepProvider } from "./types.js";

/** Google's "good" thresholds for Core Web Vitals, field data, 75th percentile */
const GOOD = { lcpMs: 2500, inpMs: 200, cls: 0.1 };
const POOR = { lcpMs: 4000, inpMs: 500, cls: 0.25 };
const PAGES = 15;

interface PsiResponse {
  loadingExperience?: {
    overall_category?: string;
    metrics?: Record<string, { percentile: number; category: string }>;
  };
  lighthouseResult?: { categories?: { performance?: { score?: number } } };
  error?: { message?: string };
}

export const pagespeed: DeepProvider = {
  id: "pagespeed",
  name: "Google PageSpeed Insights",
  hosts: ["www.googleapis.com"],
  envVars: ["SHIPSEO_PAGESPEED_KEY"],
  defaultBase: "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
  // PageSpeed works without a key at low volume, so it counts as connected when the user opts in with the key
  // or with SHIPSEO_PAGESPEED=1. Keeping it opt-in means the free crawl stays local-only by default.
  connected: (env) => Boolean(env.SHIPSEO_PAGESPEED_KEY) || env.SHIPSEO_PAGESPEED === "1",
  // Note: without a key the quota is shared with everyone on the internet and is often exhausted. The key is free.
  estimate: (ctx) => {
    const n = Math.min(PAGES, keyPages(ctx, PAGES).length);
    return { requests: n, usd: 0, note: `${n} pages, mobile strategy, free API` };
  },
  async run({ ctx, env, fetch, cache, log }) {
    const findings: Finding[] = [];
    const notes: string[] = [];
    const data: Record<string, unknown> = {};
    let requests = 0;
    const key = env.SHIPSEO_PAGESPEED_KEY;
    for (const p of keyPages(ctx, PAGES)) {
      const cacheKey = `psi:mobile:${p.url}`;
      let res = cache.get<PsiResponse>(cacheKey);
      if (!res) {
        const u = new URL(baseUrl(pagespeed, env));
        u.searchParams.set("url", p.url);
        u.searchParams.set("strategy", "mobile");
        u.searchParams.set("category", "performance");
        if (key) u.searchParams.set("key", key);
        requests++;
        try {
          const r = await fetch(u.toString());
          res = (await r.json()) as PsiResponse;
          if (!r.ok) {
            const msg = res.error?.message ?? "";
            if (r.status === 429 || /quota/i.test(msg)) {
              notes.push(
                key
                  ? `PageSpeed quota exceeded for your key after ${requests} requests; try again tomorrow or raise the quota in Google Cloud`
                  : `PageSpeed's shared keyless quota is exhausted (it is shared by everyone without a key). Add a free key as SHIPSEO_PAGESPEED_KEY: https://developers.google.com/speed/docs/insights/v5/get-started`,
              );
              break;
            }
            notes.push(`${p.url}: PageSpeed ${r.status} ${msg}`.trim());
            if (notes.length >= 3) {
              notes.push("Stopped after repeated errors");
              break;
            }
            continue;
          }
          cache.set(cacheKey, res);
        } catch (e) {
          notes.push(`${p.url}: ${(e as Error).message}`);
          continue;
        }
      }
      const m = res.loadingExperience?.metrics ?? {};
      const lcp = m.LARGEST_CONTENTFUL_PAINT_MS?.percentile;
      const inp = m.INTERACTION_TO_NEXT_PAINT?.percentile;
      const cls = m.CUMULATIVE_LAYOUT_SHIFT_SCORE ? m.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100 : undefined;
      const score = res.lighthouseResult?.categories?.performance?.score;
      data[p.url] = { lcp, inp, cls, score, field: res.loadingExperience?.overall_category ?? null };
      log(`pagespeed ${p.url} lcp=${lcp ?? "-"} inp=${inp ?? "-"} cls=${cls ?? "-"} score=${score ?? "-"}`);

      const sev = (v: number | undefined, good: number, poor: number) => (v === undefined ? null : v > poor ? ("high" as const) : v > good ? ("medium" as const) : null);
      const checks: [string, number | undefined, number, number, string, string][] = [
        ["cwv.lcp", lcp, GOOD.lcpMs, POOR.lcpMs, "Largest Contentful Paint", "Serve the hero image or text sooner: preload it, size it correctly, cut render-blocking CSS and scripts, and make sure the server responds fast."],
        ["cwv.inp", inp, GOOD.inpMs, POOR.inpMs, "Interaction to Next Paint", "Break up long JavaScript tasks, defer third-party scripts, and keep event handlers short."],
        ["cwv.cls", cls, GOOD.cls, POOR.cls, "Cumulative Layout Shift", "Give images, ads and embeds explicit width and height, and avoid inserting content above what is already visible."],
      ];
      for (const [id, v, good, poor, label, recipe] of checks) {
        const s = sev(v, good, poor);
        if (!s) continue;
        findings.push(
          finding(
            id,
            s,
            p.url,
            `${label} is ${id === "cwv.cls" ? v : `${v} ms`} at the 75th percentile for real Chrome users (good is under ${id === "cwv.cls" ? good : `${good} ms`})`,
            { kind: "content", recipe, safe: false },
            `Re-run with PageSpeed connected: ${label} under the good threshold`,
            { value: v, good, poor, source: "CrUX field data via PageSpeed Insights" },
          ),
        );
      }
      if (score !== undefined && score < 0.5) {
        findings.push(
          finding(
            "perf.lab-score-low",
            "low",
            p.url,
            `Lighthouse performance score ${Math.round(score * 100)}/100 on mobile (lab test, not real users)`,
            { kind: "content", recipe: "Open the page in PageSpeed Insights for the itemised opportunities. Lab scores vary run to run; the field metrics above are what Google ranks on.", safe: false },
            "Re-run with PageSpeed connected: lab score 50 or above",
            { score },
          ),
        );
      }
    }
    if (!Object.keys(data).length && !notes.length) notes.push("PageSpeed returned no data");
    return { findings, data, requestsMade: requests, usdSpent: 0, notes };
  },
};
