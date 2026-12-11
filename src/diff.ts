import type { CrawlResult, Finding } from "./types.js";

export interface DiffResult {
  fixed: Finding[];
  fixedElsewhere: Finding[];
  stillOpen: Finding[];
  new: Finding[];
  /** New findings on a numeric boundary (title length, word count) within the flap margin. Not regressions. */
  borderline: Finding[];
  /** Findings on pages the after-crawl did not fetch. Never counted as fixed. */
  notRechecked: Finding[];
  attempted: number;
}

const FILE_LEVEL = new Set(["robots.blocked-in-sitemap"]);

const trim = (u: string) => u.replace(/\/$/, "");

export function findingKey(f: Finding): string {
  return `${f.id} ${trim(f.url)}`;
}

/** Accepts keys built by hand from `finding.url` (with or without trailing slash, any whitespace). */
export function normaliseKey(key: string): string {
  const m = key.trim().match(/^(\S+)\s+(\S+)$/);
  return m ? `${m[1]} ${trim(m[2])}` : key.trim();
}

/** Checks whose evidence is a number against a threshold, and how far inside the threshold still counts as the same state. */
const BOUNDARY: Record<string, { field: string; margin: number }> = {
  "title.length": { field: "length", margin: 3 },
  "meta.description.length": { field: "length", margin: 5 },
  "html.thin-server-html": { field: "wordCount", margin: 10 },
};

function isBorderline(f: Finding): boolean {
  const b = BOUNDARY[f.id];
  if (!b || !f.data) return false;
  const value = Number(f.data[b.field]);
  const threshold = Number(f.data.threshold);
  if (Number.isNaN(value) || Number.isNaN(threshold)) return false;
  return Math.abs(value - threshold) <= b.margin;
}

/**
 * Compare two crawls. `attempted` is the set of finding keys the agent tried to fix;
 * findings that disappeared without being attempted are reported as fixed elsewhere, not claimed.
 */
export function diff(before: CrawlResult, after: CrawlResult, attempted: string[] = []): DiffResult {
  const attemptedSet = new Set(attempted.map(normaliseKey));
  const afterKeys = new Set(after.findings.map(findingKey));
  const beforeKeys = new Set(before.findings.map(findingKey));
  const afterPages = new Set(after.context.pages.map((p) => trim(p.url)));
  const afterRequested = new Set(after.context.pages.map((p) => trim(p.requestedUrl)));
  const bare = (u: string) => {
    try {
      const x = new URL(u);
      return { host: x.hostname.replace(/^www\./, ""), root: x.pathname === "/" && !x.search };
    } catch {
      return { host: "", root: false };
    }
  };
  const originHost = bare(after.context.origin).host;
  // robots, sitemaps, llms.txt and the origin variants (http://, www) are site-level: they are never "pages the re-check missed".
  const siteLevel = (f: Finding) => {
    if (/\/(robots|llms)\.txt$|sitemap[^/]*\.xml$/.test(f.url)) return true;
    // Worked out from robots.txt and the sitemap alone, both re-read on every run, so the page need not be fetched.
    // The crawler skips robots-disallowed pages, so these URLs are never in the page list.
    if (FILE_LEVEL.has(f.id)) return true;
    const b = bare(f.url);
    return b.root && b.host === originHost;
  };

  const fixed: Finding[] = [];
  const fixedElsewhere: Finding[] = [];
  const stillOpen: Finding[] = [];
  const notRechecked: Finding[] = [];
  for (const f of before.findings) {
    const k = findingKey(f);
    if (afterKeys.has(k)) {
      stillOpen.push(f);
      continue;
    }
    const pageSeen = afterPages.has(trim(f.url)) || afterRequested.has(trim(f.url)) || siteLevel(f);
    if (!pageSeen) {
      notRechecked.push(f);
      continue;
    }
    if (attemptedSet.size === 0 || attemptedSet.has(k)) fixed.push(f);
    else fixedElsewhere.push(f);
  }
  const added = after.findings.filter((f) => !beforeKeys.has(findingKey(f)));
  const borderline = added.filter(isBorderline);
  const genuinelyNew = added.filter((f) => !isBorderline(f));
  return { fixed, fixedElsewhere, stillOpen, new: genuinelyNew, borderline, notRechecked, attempted: attemptedSet.size };
}

function short(url: string, origin: string): string {
  return url.startsWith(origin) ? url.slice(origin.length) || "/" : url;
}

export function renderDiff(before: CrawlResult, after: CrawlResult, d: DiffResult): string {
  const origin = before.context.origin;
  const lines: string[] = [];
  lines.push(`## ShipSEO: ${d.fixed.length} fixed, ${d.stillOpen.length} still open, ${d.new.length} new`);
  lines.push("");
  lines.push(
    `Before: ${before.summary.findings} findings across ${before.summary.pages} pages. After: ${after.summary.findings} findings across ${after.summary.pages} pages.` +
      (d.notRechecked.length ? ` ${d.notRechecked.length} finding${d.notRechecked.length === 1 ? " was" : "s were"} on pages the re-check did not fetch and ${d.notRechecked.length === 1 ? "is" : "are"} not counted.` : ""),
  );
  lines.push("");

  const table = (title: string, fs: Finding[], note?: string) => {
    if (!fs.length) return;
    lines.push(`### ${title} (${fs.length})`);
    lines.push("");
    if (note) {
      lines.push(note);
      lines.push("");
    }
    lines.push("| Check | URL | Evidence |");
    lines.push("|---|---|---|");
    for (const f of fs.slice(0, 50)) lines.push(`| \`${f.id}\` | \`${short(f.url, origin)}\` | ${f.evidence.replace(/\|/g, "\\|")} |`);
    if (fs.length > 50) lines.push(`| | and ${fs.length - 50} more | |`);
    lines.push("");
  };

  table("Fixed in this change", d.fixed);
  table("Fixed, but not by this change", d.fixedElsewhere);
  table("Still open", d.stillOpen);
  table("New since the baseline", d.new, "> New findings after a fix usually mean the fix introduced a regression. Check these before merging.");
  table("Borderline (threshold noise, not regressions)", d.borderline, "> These sit within a few units of a length or word-count threshold and flipped without a content change.");
  table("Not re-checked", d.notRechecked, "> Pages absent from the after-crawl. Re-run `recheck` without `--max`, or against the full `before.json`.");
  return lines.join("\n");
}
