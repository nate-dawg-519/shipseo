import { crawl } from "./crawler.js";
import { runChecks } from "./checks/index.js";
import { summarise } from "./report.js";
import type { CrawlOptions, CrawlResult } from "./types.js";

export { crawl, swapOrigin, OriginUnreachableError, AI_PROBE_AGENTS } from "./crawler.js";
export { allChecks, runChecks } from "./checks/index.js";
export { renderReport, summarise, scopeOf } from "./report.js";
export { diff, renderDiff, findingKey, normaliseKey } from "./diff.js";
export { parsePage } from "./page.js";
export { parseRobots, isAllowed, isFullyBlocked } from "./robots.js";
export { NetworkPolicy, HostNotAllowedError, guardedFetch, redact, redactKnownKeys, KEY_ENV_VARS } from "./network.js";
export * from "./types.js";

export const VERSION = "0.2.1";

export async function audit(opts: CrawlOptions): Promise<CrawlResult> {
  const started = Date.now();
  const context = await crawl(opts);
  const findings = runChecks(context);
  return {
    shipseo: VERSION,
    context,
    findings,
    summary: summarise(findings, context, Date.now() - started),
  };
}
