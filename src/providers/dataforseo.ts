import type { Finding } from "../types.js";
import { finding } from "../checks/helpers.js";
import { baseUrl, brandOf, keyPages, queryFor, type DeepProvider } from "./types.js";

/** Live advanced Google SERP, per request. DataForSEO publishes from $0.0006 for standard; live advanced is higher. Conservative figure. */
const USD_PER_SERP = 0.002;
const QUERIES = 10;

interface SerpItem {
  type: string;
  rank_group?: number;
  url?: string;
  domain?: string;
  title?: string;
  items?: SerpItem[];
  references?: { url?: string; domain?: string }[];
}
interface SerpResponse {
  status_code?: number;
  status_message?: string;
  tasks?: { status_code?: number; status_message?: string; cost?: number; result?: { items?: SerpItem[]; item_types?: string[] }[] }[];
}

const bareHost = (h: string) => h.toLowerCase().replace(/^www\./, "");

export const dataforseo: DeepProvider = {
  id: "dataforseo",
  name: "DataForSEO",
  hosts: ["api.dataforseo.com"],
  envVars: ["SHIPSEO_DATAFORSEO_LOGIN", "SHIPSEO_DATAFORSEO_PASSWORD"],
  defaultBase: "https://api.dataforseo.com/v3",
  connected: (env) => Boolean(env.SHIPSEO_DATAFORSEO_LOGIN && env.SHIPSEO_DATAFORSEO_PASSWORD),
  estimate: (ctx) => {
    const brand = brandOf(ctx);
    const qs = keyPages(ctx, QUERIES).map((p) => queryFor(p, brand)).filter(Boolean);
    return { requests: qs.length, usd: qs.length * USD_PER_SERP, note: `${qs.length} Google searches, one per key page title` };
  },
  async run({ ctx, env, fetch, cache, log, budgetUsd }) {
    const findings: Finding[] = [];
    const notes: string[] = [];
    const data: Record<string, unknown> = {};
    const site = bareHost(new URL(ctx.origin).hostname);
    const brand = brandOf(ctx);
    const auth = "Basic " + Buffer.from(`${env.SHIPSEO_DATAFORSEO_LOGIN}:${env.SHIPSEO_DATAFORSEO_PASSWORD}`).toString("base64");
    const location = Number(env.SHIPSEO_DATAFORSEO_LOCATION ?? 2826); // 2826 = United Kingdom
    const language = env.SHIPSEO_DATAFORSEO_LANGUAGE ?? "en";
    let requests = 0;
    let spent = 0;

    for (const p of keyPages(ctx, QUERIES)) {
      const q = queryFor(p, brand);
      if (!q) continue;
      if (spent + USD_PER_SERP > budgetUsd) {
        notes.push(`Budget of $${budgetUsd.toFixed(2)} reached after ${requests} searches; raise --budget to check more pages`);
        break;
      }
      const cacheKey = `dfs:serp:${location}:${language}:${q}`;
      let items = cache.get<SerpItem[]>(cacheKey);
      if (!items) {
        requests++;
        try {
          const r = await fetch(`${baseUrl(dataforseo, env)}/serp/google/organic/live/advanced`, {
            method: "POST",
            headers: { authorization: auth, "content-type": "application/json" },
            body: JSON.stringify([{ keyword: q, location_code: location, language_code: language, device: "desktop", depth: 20 }]),
          });
          const body = (await r.json()) as SerpResponse;
          const task = body.tasks?.[0];
          if (!r.ok || (task?.status_code ?? 0) >= 40000) {
            notes.push(`"${q}": DataForSEO ${task?.status_message ?? body.status_message ?? r.status}`);
            if (r.status === 401 || r.status === 402 || notes.length >= 3) {
              notes.push(r.status === 401 ? "Check SHIPSEO_DATAFORSEO_LOGIN and SHIPSEO_DATAFORSEO_PASSWORD" : r.status === 402 ? "DataForSEO balance is empty; top up to continue" : "Stopped after repeated errors");
              break;
            }
            continue;
          }
          spent += task?.cost ?? USD_PER_SERP;
          items = task?.result?.[0]?.items ?? [];
          cache.set(cacheKey, items);
        } catch (e) {
          notes.push(`"${q}": ${(e as Error).message}`);
          continue;
        }
      }
      const organic = items.filter((i) => i.type === "organic");
      const mine = organic.find((i) => i.domain && bareHost(i.domain) === site);
      const aio = items.find((i) => i.type === "ai_overview");
      const aioCites = aio ? (aio.references ?? []).concat((aio.items ?? []).flatMap((x) => x.references ?? [])).some((r) => r.domain && bareHost(r.domain) === site) : null;
      const top = organic.slice(0, 3).map((i) => i.domain).filter(Boolean);
      data[p.url] = { query: q, rank: mine?.rank_group ?? null, aiOverview: Boolean(aio), citedInAiOverview: aioCites, top3: top };
      log(`dataforseo "${q}" rank=${mine?.rank_group ?? "none"} aio=${aio ? (aioCites ? "cited" : "not cited") : "none"}`);

      if (!mine) {
        findings.push(
          finding(
            "rank.not-in-top-20",
            "medium",
            p.url,
            `Not in Google's top 20 for "${q}" (the page's own title). Top results: ${top.join(", ") || "none"}`,
            {
              kind: "content",
              recipe: "If this page is meant to rank for its own title, it is either not indexed, outranked, or the title does not match what people search. Check Search Console for the query, then compare the page with the top three.",
              safe: false,
            },
            "Re-run with DataForSEO connected: the page appears in the top 20 for its title",
            { query: q, top3: top, location, language },
          ),
        );
      }
      if (aio && aioCites === false) {
        findings.push(
          finding(
            "ai.overview-not-cited",
            "medium",
            p.url,
            `Google shows an AI Overview for "${q}" and this site is not one of its sources`,
            {
              kind: "content",
              recipe: "AI Overviews cite pages that answer the question directly near the top, with clear headings and a short factual summary. Add a concise answer paragraph under the h1 and make sure the page is indexable and fast.",
              safe: false,
            },
            "Re-run with DataForSEO connected: the site appears in the AI Overview sources",
            { query: q },
          ),
        );
      }
    }
    return { findings, data, requestsMade: requests, usdSpent: spent, notes };
  },
};
