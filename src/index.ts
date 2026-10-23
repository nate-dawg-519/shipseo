import { crawl } from "./crawler.js";
import { runChecks } from "./checks/index.js";
import { summarise } from "./report.js";
import type { CrawlOptions, CrawlResult } from "./types.js";

export { crawl } from "./crawler.js";
export { allChecks, runChecks } from "./checks/index.js";
export { renderReport, summarise } from "./report.js";
export { diff, renderDiff, findingKey } from "./diff.js";
export { parsePage } from "./page.js";
export { parseRobots, isAllowed, isFullyBlocked } from "./robots.js";
export * from "./types.js";

export const VERSION = "0.1.0";

export async function audit(opts: CrawlOptions): Promise<CrawlResult> {
  const started = Date.now();
  const context = await crawl(opts);
  const findings = runChecks(context);
  return {
    shipseo: VERSION,
    context,
    findings,
    summary: summarise(findings, context.pages.length, Date.now() - started),
  };
}
