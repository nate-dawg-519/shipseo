#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { audit, VERSION } from "./index.js";
import { diff, renderDiff } from "./diff.js";
import { renderReport } from "./report.js";
import type { CrawlResult } from "./types.js";

const HELP = `shipseo ${VERSION}

Usage:
  shipseo crawl <url> [options]      Crawl a site, run checks, write findings.json and report.md
  shipseo recheck <url> [options]    Re-check the URLs from an earlier findings.json (use with --base)
  shipseo diff <before> <after>      Compare two findings.json files, print a Markdown table
  shipseo checks                     List every check id with severity and whether its fix is safe

Options:
  --out <dir>        Output directory (default: shipseo)
  --max <n>          Maximum pages to crawl (default: 500)
  --concurrency <n>  Parallel requests (default: 8)
  --delay <ms>       Pause between requests, one at a time (for sites that rate-limit)
  --base <url>       Fetch from this origin instead (e.g. http://localhost:3000) but report URLs as the live site
  --from <file>      For recheck: findings.json to take URLs from (default: <out>/before.json)
  --attempted <file> For diff: JSON array of "id url" keys the agent tried to fix
  --quiet            No progress output
  --json             Print findings JSON to stdout instead of writing files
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
  const log = flags.quiet || flags.json ? () => {} : (m: string) => process.stderr.write(m + "\n");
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
    };
    let outName = "before";
    if (cmd === "recheck") {
      const from = typeof flags.from === "string" ? flags.from : join(outDir, "before.json");
      const prev = readResult(from);
      opts.urls = [...new Set(prev.context.pages.filter((p) => !p.redirectChain.length).map((p) => p.url))];
      outName = "after";
      log(`re-checking ${opts.urls.length} urls from ${from}`);
    }
    const result = await audit(opts);
    if (flags.json) {
      process.stdout.write(JSON.stringify(result, null, 2) + "\n");
      return;
    }
    mkdirSync(outDir, { recursive: true });
    const jsonPath = join(outDir, `${outName}.json`);
    writeFileSync(jsonPath, JSON.stringify(result, null, 2));
    const mdPath = join(outDir, `${outName === "before" ? "report" : "report-after"}.md`);
    writeFileSync(mdPath, renderReport(result));
    const s = result.summary;
    log("");
    log(`${s.pages} pages, ${s.findings} findings (critical ${s.bySeverity.critical}, high ${s.bySeverity.high}, medium ${s.bySeverity.medium}, low ${s.bySeverity.low}), ${s.safeFixes} safe fixes`);
    log(`wrote ${jsonPath} and ${mdPath}`);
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
  process.stderr.write(`shipseo: ${(e as Error).message}\n`);
  process.exit(1);
});
