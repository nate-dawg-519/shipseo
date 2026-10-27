#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { audit, OriginUnreachableError, VERSION } from "./index.js";
import { diff, renderDiff } from "./diff.js";
import { renderReport } from "./report.js";
import type { CrawlResult } from "./types.js";
import { redact, redactKnownKeys } from "./network.js";

const HELP = `shipseo ${VERSION}

Usage:
  shipseo crawl <url> [options]      Crawl a site, run checks, write before.json and report.md
  shipseo recheck <url> [options]    Re-check every URL from an earlier crawl (use with --base for a local build)
  shipseo diff <before> <after>      Compare two crawls, print a Markdown table for the PR body
  shipseo checks                     List every check id

Options:
  --out <dir>        Output directory (default: shipseo)
  --max <n>          Maximum pages to discover (default: 500). Ignored by recheck, which fetches every URL in --from
  --concurrency <n>  Parallel requests (default: 8)
  --delay <ms>       Pause between requests, one at a time (for sites that rate-limit)
  --base <url>       Fetch from this origin instead (e.g. http://localhost:3100) but report URLs as the live site
  --from <file>      For recheck: the crawl to take URLs from (default: <out>/before.json)
  --attempted <file> For diff: JSON array of "id url" keys the agent tried to fix
  --full             Report lists every row instead of the first 25 per check
  --quiet            Phase lines only, no per-URL output
  --json             Print the result to stdout instead of writing files

Exit codes: 0 ok, 1 usage or internal error, 2 origin unreachable (no report written)

Privacy: ShipSEO only ever contacts the site you point it at (and, if you use --base, your local build).
It sends nothing to the ShipSEO authors or anyone else, keeps no account, and has no telemetry.
Reports are written to the output directory on this machine and nowhere else.
Every request passes through a host allowlist; anything off-site is refused and counted in the report.
`;

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else positional.push(a);
  }
  return { positional, flags };
}

function readResult(path: string): CrawlResult {
  return JSON.parse(readFileSync(path, "utf8")) as CrawlResult;
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [cmd, ...rest] = positional;
  const scrub = (m: string) => redactKnownKeys(redact(m));
  const err = (m: string) => process.stderr.write(scrub(m) + "\n");
  const progress = flags.json ? () => {} : err;
  const log = flags.quiet || flags.json ? () => {} : err;
  const outDir = typeof flags.out === "string" ? flags.out : "shipseo";

  if (!cmd || cmd === "help" || flags.help) {
    process.stdout.write(HELP);
    return;
  }

  if (cmd === "checks") {
    const { allChecks } = await import("./checks/index.js");
    for (const c of allChecks) process.stdout.write(`${c.id}\n`);
    return;
  }

  if (cmd === "crawl" || cmd === "recheck") {
    const url = rest[0];
    if (!url) throw new Error(`Usage: shipseo ${cmd} <url>`);
    const opts = {
      url: url.startsWith("http") ? url : `https://${url}`,
      max: flags.max ? Number(flags.max) : undefined,
      concurrency: flags.concurrency ? Number(flags.concurrency) : undefined,
      base: typeof flags.base === "string" ? flags.base : undefined,
      delayMs: flags.delay ? Number(flags.delay) : undefined,
      urls: undefined as string[] | undefined,
      log,
      progress,
    };
    let outName = "before";
    if (cmd === "recheck") {
      const from = typeof flags.from === "string" ? flags.from : join(outDir, "before.json");
      const prev = readResult(from);
      opts.urls = [...new Set(prev.context.pages.flatMap((p) => [p.requestedUrl, p.url]))];
      outName = "after";
      progress(`re-checking all ${opts.urls.length} urls from ${from}`);
    }
    const result = await audit(opts);
    const json = scrub(JSON.stringify(result, null, 2));
    if (flags.json) {
      process.stdout.write(json + "\n");
      return;
    }
    mkdirSync(outDir, { recursive: true });
    const jsonPath = join(outDir, `${outName}.json`);
    writeFileSync(jsonPath, json);
    const mdPath = join(outDir, `${outName === "before" ? "report" : "report-after"}.md`);
    writeFileSync(mdPath, scrub(renderReport(result, { full: Boolean(flags.full) })));
    const s = result.summary;
    progress("");
    progress(`${s.pages} pages, ${s.findings} findings (critical ${s.bySeverity.critical}, high ${s.bySeverity.high}, medium ${s.bySeverity.medium}, low ${s.bySeverity.low}), ${s.safeFixes} safe fixes`);
    if (s.partial) progress(`partial: ${s.partial}`);
    progress(`wrote ${jsonPath} and ${mdPath}`);
    return;
  }

  if (cmd === "diff") {
    const [b, a] = rest;
    if (!b || !a) throw new Error("Usage: shipseo diff <before.json> <after.json>");
    const before = readResult(b);
    const after = readResult(a);
    const attempted = typeof flags.attempted === "string" ? (JSON.parse(readFileSync(flags.attempted, "utf8")) as string[]) : [];
    const d = diff(before, after, attempted);
    if (flags.json) process.stdout.write(JSON.stringify(d, null, 2) + "\n");
    else process.stdout.write(renderDiff(before, after, d) + "\n");
    return;
  }

  throw new Error(`Unknown command: ${cmd}\n\n${HELP}`);
}

main().catch((e) => {
  const msg = redactKnownKeys(redact((e as Error).message));
  if (e instanceof OriginUnreachableError) {
    process.stderr.write(`shipseo: ${msg}\n`);
    process.exit(2);
  }
  process.stderr.write(`shipseo: ${msg}\n`);
  process.exit(1);
});
