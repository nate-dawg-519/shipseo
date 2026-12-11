import type { Finding } from "../types.js";
import { finding } from "../checks/helpers.js";
import { baseUrl, keyPages, type DeepProvider } from "./types.js";

/**
 * Chrome UX Report: what real Chrome users experienced on this site over the last 28 days.
 *
 * Two calls types, both free with a Google Cloud API key that has the Chrome UX Report API enabled:
 *  - queryHistoryRecord for the whole origin: up to 40 weekly 28-day windows, so the report can say whether
 *    the site is getting faster or slower without ShipSEO having run before
 *  - queryRecord for each key page: today's 28-day window, page by page
 * A 404 from CrUX means "not enough Chrome traffic to publish", not an error. Small sites often get origin data
 * but no page data.
 */

/** CrUX metric name -> short name used in ShipSEO data and reports */
export const CRUX_METRICS = {
  largest_contentful_paint: "lcp",
  interaction_to_next_paint: "inp",
  cumulative_layout_shift: "cls",
  first_contentful_paint: "fcp",
  experimental_time_to_first_byte: "ttfb",
} as const;
export type MetricName = (typeof CRUX_METRICS)[keyof typeof CRUX_METRICS];

/** Google's published thresholds at the 75th percentile. LCP, INP, CLS are Core Web Vitals; FCP and TTFB are diagnostic. */
export const THRESHOLDS: Record<MetricName, { good: number; poor: number; unit: "ms" | ""; label: string; core: boolean }> = {
  lcp: { good: 2500, poor: 4000, unit: "ms", label: "Largest Contentful Paint", core: true },
  inp: { good: 200, poor: 500, unit: "ms", label: "Interaction to Next Paint", core: true },
  cls: { good: 0.1, poor: 0.25, unit: "", label: "Cumulative Layout Shift", core: true },
  fcp: { good: 1800, poor: 3000, unit: "ms", label: "First Contentful Paint", core: false },
  ttfb: { good: 800, poor: 1800, unit: "ms", label: "Time to First Byte", core: false },
};

export function rating(m: MetricName, v: number): "good" | "needs improvement" | "poor" {
  const t = THRESHOLDS[m];
  return v <= t.good ? "good" : v <= t.poor ? "needs improvement" : "poor";
}

export function fmt(m: MetricName, v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  return THRESHOLDS[m].unit === "ms" ? `${Math.round(v)} ms` : String(Math.round(v * 100) / 100);
}

const RECIPES: Record<MetricName, string> = {
  lcp: "Serve the hero image or text sooner: preload it, size it correctly, cut render-blocking CSS and scripts, and make sure the server responds fast.",
  inp: "Break up long JavaScript tasks, defer third-party scripts, and keep event handlers short.",
  cls: "Give images, ads and embeds explicit width and height, and avoid inserting content above what is already visible.",
  fcp: "Cut render-blocking CSS and fonts, inline critical CSS, and reduce server response time.",
  ttfb: "Cache HTML at the edge or CDN, cut server work per request, and avoid redirect hops before the page.",
};

/** Pages to query one by one. Each is one free request. */
const PAGES = 20;
/** Weekly windows to fetch for the origin trend (the API allows up to 40). */
const PERIODS = 25;
/**
 * A metric is flagged as worsening when its latest p75 is at least this much worse than four weeks earlier
 * and it is no longer "good". Four weeks and 15% are a judgement call, not a Google number: enough to sit
 * above week-to-week noise on a 28-day rolling window.
 */
const TREND_WEEKS = 4;
const TREND_WORSE = 0.15;

interface CruxDate {
  year: number;
  month: number;
  day: number;
}
interface CruxRecordResponse {
  record?: {
    metrics?: Record<string, { percentiles?: { p75?: number | string } }>;
    collectionPeriod?: { firstDate: CruxDate; lastDate: CruxDate };
  };
  error?: { code?: number; message?: string };
}
interface CruxHistoryResponse {
  record?: {
    metrics?: Record<string, { percentilesTimeseries?: { p75s?: (number | string | null)[] } }>;
    collectionPeriods?: { firstDate: CruxDate; lastDate: CruxDate }[];
  };
  error?: { code?: number; message?: string };
}

export interface CruxOriginData {
  formFactor: "PHONE";
  /** lastDate of each weekly 28-day window, oldest first, YYYY-MM-DD */
  periods: string[];
  p75: Partial<Record<MetricName, (number | null)[]>>;
}
export interface CruxData {
  origin: CruxOriginData | null;
  /** Latest 28-day p75 per page, phone */
  pages: Record<string, Partial<Record<MetricName, number>>>;
  /** Pages CrUX had no data for (too little traffic) */
  noData: string[];
}

const day = (d: CruxDate) => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
const num = (v: number | string | null | undefined): number | null => (v === null || v === undefined || v === "NaN" ? null : Number(v));

/** Latest non-null value and the value TREND_WEEKS windows before it. */
export function trendOf(series: (number | null)[] | undefined): { latest: number; earlier: number } | null {
  if (!series) return null;
  let i = series.length - 1;
  while (i >= 0 && series[i] === null) i--;
  const j = i - TREND_WEEKS;
  if (i < 0 || j < 0 || series[j] === null) return null;
  return { latest: series[i] as number, earlier: series[j] as number };
}

export function cruxKey(env: NodeJS.ProcessEnv): string | undefined {
  return env.SHIPSEO_CRUX_KEY || env.SHIPSEO_PAGESPEED_KEY;
}

export const crux: DeepProvider = {
  id: "crux",
  name: "Chrome UX Report",
  hosts: ["chromeuxreport.googleapis.com"],
  envVars: ["SHIPSEO_CRUX_KEY"],
  defaultBase: "https://chromeuxreport.googleapis.com/v1/records",
  // The CrUX API always needs a key. A PageSpeed key from the same Google Cloud project works too once the
  // Chrome UX Report API is enabled on that project, so SHIPSEO_PAGESPEED_KEY counts as a fallback.
  connected: (env) => Boolean(cruxKey(env)),
  estimate: (ctx) => {
    const n = Math.min(PAGES, keyPages(ctx, PAGES).length);
    return { requests: n + 1, usd: 0, note: `site trend over ${PERIODS} weeks plus ${n} pages, phone, free API` };
  },
  async run({ ctx, env, fetch, cache, log }) {
    const findings: Finding[] = [];
    const notes: string[] = [];
    const data: CruxData = { origin: null, pages: {}, noData: [] };
    let requests = 0;
    const key = cruxKey(env);
    const base = baseUrl(crux, env);
    const originUrl = ctx.origin.replace(/\/$/, "") + "/";

    const call = async <T>(method: string, body: Record<string, unknown>): Promise<{ status: number; json: T } | null> => {
      const cacheKey = `crux:${method}:${JSON.stringify(body)}`;
      const hit = cache.get<{ status: number; json: T }>(cacheKey);
      if (hit) return hit;
      const u = new URL(`${base}:${method}`);
      if (key) u.searchParams.set("key", key);
      requests++;
      try {
        const r = await fetch(u.toString(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const out = { status: r.status, json: (await r.json()) as T };
        // 404 is a real answer (not enough traffic) and worth caching; other errors are not.
        if (r.ok || r.status === 404) cache.set(cacheKey, out);
        return out;
      } catch (e) {
        notes.push(`CrUX ${method}: ${(e as Error).message}`);
        return null;
      }
    };
    const fail = (status: number, msg: string | undefined): boolean => {
      if (status === 400 && /key/i.test(msg ?? "")) notes.push("CrUX rejected the API key. Check SHIPSEO_CRUX_KEY and that the Chrome UX Report API is enabled for it in Google Cloud");
      else if (status === 403) notes.push("CrUX refused the key (403). Enable the Chrome UX Report API on the key's Google Cloud project");
      else if (status === 429) notes.push("CrUX quota exceeded; try again in a minute");
      else return false;
      return true;
    };

    // 1. Origin history
    const metrics = Object.keys(CRUX_METRICS);
    const h = await call<CruxHistoryResponse>("queryHistoryRecord", { origin: ctx.origin.replace(/\/$/, ""), formFactor: "PHONE", metrics, collectionPeriodCount: PERIODS });
    if (h && h.status === 200 && h.json.record) {
      const rec = h.json.record;
      const origin: CruxOriginData = { formFactor: "PHONE", periods: (rec.collectionPeriods ?? []).map((p) => day(p.lastDate)), p75: {} };
      for (const [name, short] of Object.entries(CRUX_METRICS)) {
        const s = rec.metrics?.[name]?.percentilesTimeseries?.p75s;
        if (s) origin.p75[short] = s.map(num);
      }
      data.origin = origin;
      log(`crux origin: ${origin.periods.length} weeks, latest window ending ${origin.periods.at(-1) ?? "-"}`);
    } else if (h && h.status === 404) {
      notes.push("Chrome UX Report has no data for this site yet: it needs enough real Chrome visitors over 28 days. Nothing is wrong.");
    } else if (h && fail(h.status, h.json.error?.message)) {
      return { findings, data: data as unknown as Record<string, unknown>, requestsMade: requests, usdSpent: 0, notes };
    } else if (h) {
      notes.push(`CrUX history ${h.status} ${h.json.error?.message ?? ""}`.trim());
    }

    // Origin findings: latest window against thresholds, then the four-week trend.
    if (data.origin) {
      for (const [m, series] of Object.entries(data.origin.p75) as [MetricName, (number | null)[]][]) {
        const latest = [...series].reverse().find((v) => v !== null) ?? null;
        const t = THRESHOLDS[m];
        if (latest !== null && t.core && latest > t.good) {
          findings.push(
            finding(
              `cwv.origin-${m}`,
              latest > t.poor ? "high" : "medium",
              originUrl,
              `Across the whole site, ${t.label} is ${fmt(m, latest)} at the 75th percentile for real Chrome users on phones (good is ${fmt(m, t.good)} or less)`,
              { kind: "content", recipe: `${RECIPES[m]} Start with the templates that carry the most traffic; the per-page rows show where.`, safe: false },
              `Re-run with CrUX connected: site-wide ${t.label} at or under ${fmt(m, t.good)}. CrUX is a 28-day rolling window, so a fix takes up to four weeks to show fully`,
              { metric: m, value: latest, good: t.good, poor: t.poor, source: "Chrome UX Report, origin, phone" },
            ),
          );
        }
        const tr = trendOf(series);
        if (tr && tr.earlier > 0 && (tr.latest - tr.earlier) / tr.earlier >= TREND_WORSE && rating(m, tr.latest) !== "good") {
          findings.push(
            finding(
              `cwv.worsening-${m}`,
              "medium",
              originUrl,
              `${t.label} got worse for real users: ${fmt(m, tr.earlier)} four weeks ago, ${fmt(m, tr.latest)} now (${rating(m, tr.latest)})`,
              { kind: "content", recipe: `Something shipped in the last month slowed the site. Look at deploys, new third-party scripts and heavier images from that period. ${RECIPES[m]}`, safe: false },
              `Re-run with CrUX connected: ${t.label} back to ${fmt(m, tr.earlier)} or better`,
              { metric: m, earlier: tr.earlier, latest: tr.latest, weeks: TREND_WEEKS, source: "Chrome UX Report history, origin, phone" },
            ),
          );
        }
      }
    }

    // 2. Pages. Skip if the origin has no data: no page will either.
    if (!(h && h.status === 404)) {
      for (const p of keyPages(ctx, PAGES)) {
        const r = await call<CruxRecordResponse>("queryRecord", { url: p.url, formFactor: "PHONE", metrics });
        if (!r) continue;
        if (r.status === 404) {
          data.noData.push(p.url);
          continue;
        }
        if (r.status !== 200) {
          if (fail(r.status, r.json.error?.message)) break;
          notes.push(`${p.url}: CrUX ${r.status}`);
          continue;
        }
        const row: Partial<Record<MetricName, number>> = {};
        for (const [name, short] of Object.entries(CRUX_METRICS)) {
          const v = num(r.json.record?.metrics?.[name]?.percentiles?.p75);
          if (v !== null) row[short] = v;
        }
        data.pages[p.url] = row;
        log(`crux ${p.url} lcp=${fmt("lcp", row.lcp)} inp=${fmt("inp", row.inp)} cls=${fmt("cls", row.cls)}`);
        for (const m of ["lcp", "inp", "cls"] as const) {
          const v = row[m];
          const t = THRESHOLDS[m];
          if (v === undefined || v <= t.good) continue;
          // Same ids as the PageSpeed provider, so connecting both never double-counts a page.
          findings.push(
            finding(
              `cwv.${m}`,
              v > t.poor ? "high" : "medium",
              p.url,
              `${t.label} is ${fmt(m, v)} at the 75th percentile for real Chrome users (good is under ${fmt(m, t.good)})`,
              { kind: "content", recipe: RECIPES[m], safe: false },
              `Re-run with CrUX connected: ${t.label} under the good threshold`,
              { value: v, good: t.good, poor: t.poor, source: "Chrome UX Report, page, phone" },
            ),
          );
        }
      }
      if (data.noData.length) notes.push(`${data.noData.length} of ${data.noData.length + Object.keys(data.pages).length} pages have too few Chrome visitors for page-level data`);
    }
    return { findings, data: data as unknown as Record<string, unknown>, requestsMade: requests, usdSpent: 0, notes };
  },
};
