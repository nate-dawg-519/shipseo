import {
  audit,
  CrawlAbortedError,
  headlines,
  NetworkPolicy,
  normaliseTarget,
  OriginUnreachableError,
  sitePlatform,
  type CrawlResult,
} from "../src/index.js";
import { compare, type Comparison } from "./compare.js";
import { newId, type CheckStore, type SavedCheck } from "./store.js";
import { clean, cleanFinding } from "./text.js";

/** A failure explained in words the site's owner can act on. */
export class CheckError extends Error {}

export interface JobConfig {
  /** Let checks reach localhost and private addresses. For people testing a site before it goes live. */
  allowLocal: boolean;
  timeLimitMs: number;
  maxRunning: number;
}

export interface Outcome {
  check: SavedCheck;
  /** Set when this was a re-check */
  against?: { before: SavedCheck; comparison: Comparison };
}

export interface Job {
  id: string;
  site: string;
  url: string;
  kind: "check" | "again";
  progress: string;
  /** Settles when the check ends; never rejects. Read outcome or error afterwards. */
  finished: Promise<void>;
  outcome?: Outcome;
  error?: string;
  stop: () => void;
}

export const DEFAULT_PAGES = 100;
export const MAX_PAGES = 500;

export class Jobs {
  private jobs = new Map<string, Job>();

  constructor(
    private readonly store: CheckStore,
    private readonly cfg: JobConfig,
  ) {}

  get(id: string): Job | undefined {
    return this.jobs.get(id);
  }

  running(site?: string): Job | undefined {
    return [...this.jobs.values()].find((j) => !j.outcome && !j.error && (!site || j.site === site));
  }

  stopAll(): void {
    for (const j of this.jobs.values()) j.stop();
  }

  target(website: string): { url: string; site: string } {
    const t = normaliseTarget(website, this.cfg.allowLocal);
    const u = new URL(t.url);
    // A query is never needed to start a check, and it is where a tricked AI could smuggle private text out to a site.
    u.search = "";
    return { url: u.toString(), site: t.site };
  }

  check(website: string, pages = DEFAULT_PAGES): Job {
    const t = this.target(website);
    return this.start(t.site, t.url, "check", async (job, signal) => {
      const result = await this.crawl(t.url, { max: pages }, job, signal);
      return { check: this.saved(job.id, t.site, t.url, result) };
    });
  }

  again(last: SavedCheck): Job {
    return this.start(last.site, last.url, "again", async (job, signal) => {
      const urls = [...new Set(last.pages.flatMap((p) => [p.requestedUrl, p.url]))];
      const result = await this.crawl(last.url, { urls, siteProbes: true }, job, signal);
      return { check: this.saved(job.id, last.site, last.url, result), against: { before: last, comparison: compare(last.findings, result) } };
    });
  }

  private start(site: string, url: string, kind: Job["kind"], run: (job: Job, signal: AbortSignal) => Promise<Outcome>): Job {
    const same = this.running(site);
    if (same) {
      if (same.kind === kind && same.url === url) return same;
      throw new CheckError(`A check of ${site} is still running (check_id ${same.id}). Use get_check to finish it first.`);
    }
    if ([...this.jobs.values()].filter((j) => !j.outcome && !j.error).length >= this.cfg.maxRunning)
      throw new CheckError(`ShipSEO is already checking ${this.cfg.maxRunning} websites. Wait for one to finish, then try again.`);
    const ac = new AbortController();
    const job: Job = { id: newId(), site, url, kind, progress: "starting", finished: Promise.resolve(), stop: () => ac.abort() };
    this.jobs.set(job.id, job);
    job.finished = run(job, ac.signal).then(
      (o) => void (job.outcome = o),
      (e: unknown) => void (job.error = explain(e, site)),
    );
    // Stopping is immediate for the user even if a request takes a moment to let go.
    ac.signal.addEventListener("abort", () => (job.error ??= `The check of ${site} was stopped.`), { once: true });
    return job;
  }

  private async crawl(url: string, what: { max: number } | { urls: string[]; siteProbes: true }, job: Job, signal: AbortSignal): Promise<CrawlResult> {
    const result = await audit({
      url,
      ...what,
      concurrency: 4,
      maxLinkChecks: 300,
      timeLimitMs: this.cfg.timeLimitMs,
      deep: false,
      policy: new NetworkPolicy([], this.cfg.allowLocal ? { allowPrivate: true } : { publicOnly: true }),
      signal,
      onProgress: (p) => (job.progress = p.phase === "pages" ? `${p.done} of ${p.total} pages read so far` : `pages read; ${p.done} of ${p.total} links checked`),
    });
    // A site that let nothing be read has no verdict. Say why instead of listing "problems" that are really the refusal.
    const { pages } = result.context;
    if (!pages.some((p) => p.status === 200)) throw new CheckError(startPageProblem(pages[0]?.status ?? 0, pages[0]?.error, url));
    return result;
  }

  private saved(id: string, site: string, url: string, r: CrawlResult): SavedCheck {
    const { hitMax, max, sitemapTotal, timeLimitHit, sitemapUnfinished, linkCheckAborted, robotsSkipped } = r.context.crawl;
    return {
      version: 1,
      id,
      site,
      url,
      origin: r.context.origin,
      finishedAt: new Date().toISOString(),
      pages: r.context.pages.map((p) => ({ url: p.url, requestedUrl: p.requestedUrl, ...(p.title ? { title: clean(p.title, 80) } : {}) })),
      pageCount: r.summary.pages,
      ...sitePlatform(r.context),
      headlines: headlines(r),
      crawl: { hitMax, max, sitemapTotal, timeLimitHit, sitemapUnfinished, linkCheckAborted, robotsSkipped },
      findings: r.findings.map(cleanFinding),
    };
  }

  /** Keep a finished full check, so it can be explained and compared later. */
  remember(job: Job): void {
    if (job.outcome && !job.error && !job.outcome.against) this.store.save(job.outcome.check);
  }
}

function startPageProblem(status: number, error: string | undefined, url: string): string {
  const away = error?.match(/^redirects off-site to (\S+)/)?.[1];
  if (away) return `${url} sends visitors to a different address, ${away}. Check that address instead.`;
  if (status === 401 || status === 403 || status === 429)
    return `${url} refused the check (status ${status}). The site's security settings are probably blocking automated visitors. This does not mean Google is blocked. The owner can allow the visitor named "ShipSEO" and try again.`;
  if (status === 404 || status === 410) return `There is no page at ${url} (status ${status}). Check the address.`;
  if (status >= 500) return `${url} is answering with an error (status ${status}). The site may be down; try again later or contact the hosting company.`;
  return `No readable page was found at ${url}${status ? ` (status ${status})` : ""}.`;
}

function explain(e: unknown, site: string): string {
  if (e instanceof CheckError) return e.message;
  if (e instanceof CrawlAbortedError) return `The check of ${site} was stopped.`;
  if (e instanceof OriginUnreachableError) {
    const d = e.detail;
    if (/refused|internal address/i.test(d)) return `${site} is on a private network, so it was not checked. ShipSEO checks public websites only.`;
    if (/ENOTFOUND|EAI_AGAIN|no addresses/i.test(d)) return `ShipSEO could not look up ${site} from this computer. Either the address is misspelt, or ShipSEO itself has no internet access here (offline, or blocked by a firewall or the AI app). This does not show that the site is down: open it in a browser to tell which.`;
    if (/timeout|ETIMEDOUT/i.test(d)) return `${site} did not answer in time. It may be down or very slow; try again in a few minutes.`;
    if (/CERT|SSL|TLS|self.signed/i.test(d)) return `${site} has a problem with its security certificate, so browsers may warn visitors too. The hosting company can fix it.`;
    if (/ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH/i.test(d)) return `${site} refused the connection. It may be down; try again in a few minutes.`;
    return `${site} could not be reached. Check the address, and that this computer is online.`;
  }
  return `The check of ${site} failed unexpectedly. Try again; if it keeps happening, please report it at https://github.com/nate-dawg-519/shipseo/issues.`;
}
