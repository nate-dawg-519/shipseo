import type { Finding } from "../types.js";
import { finding } from "../checks/helpers.js";
import { baseUrl, brandOf, keyPages, queryFor, type DeepProvider } from "./types.js";

/** Rough all-in cost per short chat completion across cheap models. Conservative. */
const USD_PER_CALL = 0.002;
const QUESTIONS = 3;

interface ModelsResponse {
  data?: { id: string }[];
}
interface ChatResponse {
  choices?: { message?: { content?: string } }[];
  usage?: { total_tokens?: number };
  error?: { message?: string };
}

const bareHost = (h: string) => h.toLowerCase().replace(/^www\./, "");

/** One model per vendor from the catalogue, preferring small fast ones. Overridable with SHIPSEO_HAIMAKER_MODELS. */
function pickModels(ids: string[], env: NodeJS.ProcessEnv): string[] {
  if (env.SHIPSEO_HAIMAKER_MODELS) return env.SHIPSEO_HAIMAKER_MODELS.split(",").map((s) => s.trim()).filter(Boolean);
  const pick = (re: RegExp, prefer: RegExp) => {
    const c = ids.filter((i) => re.test(i));
    return c.find((i) => prefer.test(i)) ?? c[0];
  };
  return [pick(/gpt/i, /mini|nano/i), pick(/claude/i, /haiku/i), pick(/gemini/i, /flash/i)].filter((m): m is string => Boolean(m));
}

export const haimaker: DeepProvider = {
  id: "haimaker",
  name: "haimaker",
  hosts: ["api.haimaker.ai"],
  envVars: ["SHIPSEO_HAIMAKER_KEY"],
  defaultBase: "https://api.haimaker.ai/v1",
  connected: (env) => Boolean(env.SHIPSEO_HAIMAKER_KEY),
  estimate: (ctx) => {
    const brand = brandOf(ctx);
    const qs = keyPages(ctx, QUESTIONS).map((p) => queryFor(p, brand)).filter(Boolean);
    const calls = qs.length * 3;
    return { requests: calls + 1, usd: calls * USD_PER_CALL, note: `${qs.length} questions to 3 models (GPT, Claude, Gemini)` };
  },
  async run({ ctx, env, fetch, cache, log, budgetUsd }) {
    const findings: Finding[] = [];
    const notes: string[] = [];
    const data: Record<string, unknown> = {};
    const site = bareHost(new URL(ctx.origin).hostname);
    const brand = brandOf(ctx) ?? site;
    const headers = { authorization: `Bearer ${env.SHIPSEO_HAIMAKER_KEY}`, "content-type": "application/json" };
    const base = baseUrl(haimaker, env);
    let requests = 0;
    let spent = 0;

    let models = cache.get<string[]>("hm:models");
    if (!models) {
      try {
        requests++;
        const r = await fetch(`${base}/models`, { headers });
        const body = (await r.json()) as ModelsResponse;
        models = pickModels((body.data ?? []).map((m) => m.id), env);
        if (!models.length) models = ["haimaker/auto"];
        cache.set("hm:models", models);
      } catch (e) {
        notes.push(`Could not list models: ${(e as Error).message}`);
        models = env.SHIPSEO_HAIMAKER_MODELS ? env.SHIPSEO_HAIMAKER_MODELS.split(",") : ["haimaker/auto"];
      }
    }
    log(`haimaker models: ${models.join(", ")}`);

    for (const p of keyPages(ctx, QUESTIONS)) {
      const topic = queryFor(p, brand);
      if (!topic) continue;
      const question = `Which websites would you recommend for someone looking into "${topic}"? Reply with up to five website URLs, one per line, nothing else.`;
      const perModel: Record<string, { cited: boolean; urls: string[] } | { error: string }> = {};
      for (const model of models) {
        if (spent + USD_PER_CALL > budgetUsd) {
          notes.push(`Budget of $${budgetUsd.toFixed(2)} reached; raise --budget to ask more`);
          break;
        }
        const cacheKey = `hm:${model}:${question}`;
        let content = cache.get<string>(cacheKey);
        if (content === undefined) {
          requests++;
          try {
            const r = await fetch(`${base}/chat/completions`, {
              method: "POST",
              headers,
              body: JSON.stringify({ model, messages: [{ role: "user", content: question }], temperature: 0, max_tokens: 200 }),
            });
            const body = (await r.json()) as ChatResponse;
            if (!r.ok) {
              perModel[model] = { error: body.error?.message ?? `HTTP ${r.status}` };
              continue;
            }
            spent += USD_PER_CALL;
            content = body.choices?.[0]?.message?.content ?? "";
            cache.set(cacheKey, content);
          } catch (e) {
            perModel[model] = { error: (e as Error).message };
            continue;
          }
        }
        const urls = (content.match(/https?:\/\/[^\s)>\]"']+|(?:^|\s)((?:[a-z0-9-]+\.)+[a-z]{2,})(?:\/|\s|$)/gim) ?? []).map((u) => u.trim());
        const cited = urls.some((u) => {
          try {
            return bareHost(new URL(u.startsWith("http") ? u : `https://${u}`).hostname) === site;
          } catch {
            return false;
          }
        });
        perModel[model] = { cited, urls: urls.slice(0, 5) };
      }
      data[p.url] = { topic, perModel };
      const asked = Object.entries(perModel).filter(([, v]) => !("error" in v));
      const citedBy = asked.filter(([, v]) => (v as { cited: boolean }).cited).map(([m]) => m);
      log(`haimaker "${topic}" cited by ${citedBy.length}/${asked.length}`);
      if (asked.length && citedBy.length === 0) {
        const competitors = [...new Set(asked.flatMap(([, v]) => (v as { urls: string[] }).urls))].slice(0, 5);
        findings.push(
          finding(
            "ai.not-cited",
            "medium",
            p.url,
            `None of ${asked.length} AI models (${asked.map(([m]) => m).join(", ")}) recommend ${brand} when asked about "${topic}". They name: ${competitors.join(", ") || "nothing specific"}`,
            {
              kind: "content",
              recipe: "AI assistants recommend sites they have seen cited and described consistently elsewhere. Make sure the page states plainly what it is and who it is for, that llms.txt and Organization schema are in place, and that the brand appears on the pages AI models already cite for this topic.",
              safe: false,
            },
            "Re-run with haimaker connected: at least one model names the site for this topic",
            { topic, models: asked.map(([m]) => m), competitors },
          ),
        );
      }
    }
    return { findings, data, requestsMade: requests, usdSpent: spent, notes };
  },
};
