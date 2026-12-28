import { AI_PROBE_AGENTS } from "./crawler.js";
import { describeBuild, elementFor, sameBuild } from "./build.js";
import { notRead } from "./checks/helpers.js";
import type { CrawlResult, Finding } from "./types.js";

export interface DiffResult {
  fixed: Finding[];
  fixedElsewhere: Finding[];
  stillOpen: Finding[];
  new: Finding[];
  /** New findings on a numeric boundary (title length, word count) within the flap margin. Not regressions. */
  borderline: Finding[];
  /** Findings the after-crawl could not test: pages it did not fetch or that were not 200, and probes it did not run. Never counted as fixed. */
  notRechecked: Finding[];
  attempted: number;
  /** True when both runs report the same build, false when they differ, absent when either run cannot tell. */
  sameBuild?: boolean;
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

  // Findings from probes the after-crawl did not run (recheck --base skips origin variants and AI user-agent probes):
  // their absence says nothing, so they are never counted as fixed.
  const probeNotRun = (f: Finding) =>
    (f.id === "http.origin-redirect" && !(after.context.originVariants?.length)) ||
    // The time limit ended the read of the sitemaps or llms.txt, so what they hold now is not known.
    notRead(f.id, after.context) ||
    // A 429 comes and goes, so getting through once does not show that the limit was lifted.
    (f.id === "ai.bots-blocked-at-edge" && (/\b429 to /.test(f.evidence) || ["default", ...Object.keys(AI_PROBE_AGENTS)].some((n) => after.context.uaProbe?.[n] === undefined)));
  // A page that is not 200 in the after-crawl cannot show its on-page findings, so a missing page is not a fixed page.
  const afterStatus = new Map<string, number>();
  for (const p of after.context.pages) {
    afterStatus.set(trim(p.url), p.status);
    afterStatus.set(trim(p.requestedUrl), p.status);
  }
  const pageBroke = (f: Finding) => {
    if (f.id.startsWith("http.") || siteLevel(f)) return false;
    const st = afterStatus.get(trim(f.url));
    return st !== undefined && st !== 200;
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
    if (!pageSeen || probeNotRun(f) || pageBroke(f)) {
      notRechecked.push(f);
      continue;
    }
    if (attemptedSet.size === 0 || attemptedSet.has(k)) fixed.push(f);
    else fixedElsewhere.push(f);
  }
  const added = after.findings.filter((f) => !beforeKeys.has(findingKey(f)));
  const borderline = added.filter(isBorderline);
  const genuinelyNew = added.filter((f) => !isBorderline(f));
  const same = sameBuild(before.context.build, after.context.build);
  return { fixed, fixedElsewhere, stillOpen, new: genuinelyNew, borderline, notRechecked, attempted: attemptedSet.size, ...(same === undefined ? {} : { sameBuild: same }) };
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
  lines.push(...runsTable(before, after, d));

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
  lines.push(...touchedElements(before, after, d.stillOpen));
  table("New since the baseline", d.new, "> New findings after a fix usually mean the fix introduced a regression. Check these before merging.");
  table("Borderline (threshold noise, not regressions)", d.borderline, "> These sit within a few units of a length or word-count threshold and flipped without a content change.");
  table("Not re-checked", d.notRechecked, "> The re-check could not test these: the page was missing or not 200 in the after-crawl, or the probe (origin variants, AI user agents) does not run against a local build. Re-run `recheck` without `--max`, against the full `before.json`, or check them on the live site after deploy.");
  if (after.context.fetchOrigin === after.context.origin) {
    lines.push("### Row for the PR's live-check log", "");
    lines.push("> Add this row to the log; never edit earlier rows. `shipseo diff ... --log <file>` appends it for you.", "");
    lines.push(LIVE_LOG_HEADER, liveCheckRow(after, d), "");
  }
  return lines.join("\n");
}

const when = (iso: string | undefined) => (iso ? iso.slice(0, 19).replace("T", " ") : "unknown");

/** Which build each run saw, and when: the evidence that tells "not shipped yet" from "shipped, then reverted". */
function runsTable(before: CrawlResult, after: CrawlResult, d: DiffResult): string[] {
  const b = before.context;
  const a = after.context;
  const out = [
    "| Run | Checked at (UTC) | Site fetched | Build |",
    "|---|---|---|---|",
    `| Before | ${when(b.startedAt)} | ${b.fetchOrigin} | ${describeBuild(b.build)} |`,
    `| After | ${when(a.startedAt)} | ${a.fetchOrigin} | ${describeBuild(a.build)} |`,
    "",
  ];
  const live = a.fetchOrigin === a.origin;
  if (live && d.sameBuild === true && (d.stillOpen.length || d.fixed.length === 0)) {
    out.push(
      "> **Same build as the baseline.** The live site is still serving the build that was checked before the fix, so anything still open here has not been deployed yet. It is not a failed fix. Re-check once the deploy has finished.",
      "",
    );
  } else if (live && d.sameBuild === false && d.stillOpen.length) {
    out.push(
      "> **New build since the baseline.** Anything still open here was deployed and did not take, or was undone by a later deploy: compare the fix commit with the build above.",
      "",
    );
  }
  return out;
}

export const LIVE_LOG_HEADER = "| Run | Checked at (UTC) | Live build | Result | Still open |\n|---|---|---|---|---|";

/** One row for a fix PR's live-check log: run id, when, which build, the result. Rows are only ever added, never edited. */
export function liveCheckRow(after: CrawlResult, d: DiffResult): string {
  const c = after.context;
  const build = c.build?.id ?? (c.build?.assets ? `assets ${c.build.assets}` : "not reported");
  const open = [...new Set(d.stillOpen.map((f) => f.id))];
  const openText = open.length ? open.slice(0, 5).map((id) => `\`${id}\``).join(", ") + (open.length > 5 ? ` and ${open.length - 5} more` : "") : "none";
  return `| \`${c.runId ?? "unknown"}\` | ${when(c.startedAt)} | \`${build}\` | ${d.fixed.length} fixed, ${d.stillOpen.length} still open, ${d.new.length} new | ${openText} |`;
}

/**
 * Add this run to a live-check log, creating it with a header if needed. Never rewrites earlier rows, so a later
 * failing run cannot erase the passing run that proved a fix shipped. A run already in the log is not added twice.
 * Returns false when the run was already there.
 */
export function appendLiveLog(existing: string | null, after: CrawlResult, d: DiffResult): { text: string; added: boolean; append: string } {
  const row = liveCheckRow(after, d);
  const id = after.context.runId;
  const hasRows = Boolean(existing && existing.trim());
  if (id && hasRows && existing!.includes(`\`${id}\``)) return { text: existing!, added: false, append: "" };
  // What goes on the end of the file. The file is only ever appended to, never rewritten.
  const append = hasRows ? (existing!.endsWith("\n") ? "" : "\n") + row + "\n" : `${LIVE_LOG_HEADER}\n${row}\n`;
  return { text: (hasRows ? existing! : "") + append, added: true, append };
}

/** For each still-open finding, whether the element its fix touches changed between the two runs. */
function touchedElements(before: CrawlResult, after: CrawlResult, open: Finding[]): string[] {
  const pageOf = (r: CrawlResult, url: string) => r.context.pages.find((p) => trim(p.url) === trim(url) || trim(p.requestedUrl) === trim(url));
  const rows: string[] = [];
  for (const f of open) {
    const el = elementFor(f.id);
    if (!el) continue;
    const b = pageOf(before, f.url)?.elements?.[el];
    const a = pageOf(after, f.url)?.elements?.[el];
    if (!b || !a) continue;
    const method = (h: string) => (h.includes(":") ? h.split(":")[0] : "unversioned");
    const verdict =
      method(b) !== method(a)
        ? `not comparable: hashed by different ShipSEO methods (${method(b)}, ${method(a)}), so re-run the baseline`
        : b === a
          ? "unchanged since the baseline"
          : `changed (\`${b}\` to \`${a}\`), still failing`;
    rows.push(`| \`${f.id}\` | \`${short(f.url, before.context.origin)}\` | ${el} | ${verdict} |`);
  }
  if (!rows.length) return [];
  return [
    `> Did the part of the page each fix touches change? Unchanged means the fix never reached this page (not deployed, cached, or reverted); changed means it arrived and is not enough. Hashes ignore whitespace, attribute order and element order, so a template reformat is not a change; the method (${after.context.elementHashing?.version ?? "unknown"}), selectors and rules are in \`context.elementHashing\` in after.json.`,
    "",
    "| Check | URL | Element | Since the baseline |",
    "|---|---|---|---|",
    ...rows.slice(0, 50),
    "",
  ];
}
