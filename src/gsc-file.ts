import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { inflateRawSync } from "node:zlib";

/**
 * Read a Search Console Performance export without any API setup.
 *
 * In Search Console: Performance > Search results > Export > Download CSV. That gives a zip holding
 * Queries.csv, Pages.csv, Dates.csv and a few more. ShipSEO accepts the zip as downloaded, the unzipped
 * folder, or Pages.csv on its own.
 */

export interface GscRow {
  key: string;
  clicks: number;
  impressions: number;
  /** 0 to 1 */
  ctr: number;
  position: number;
}

export interface GscFileData {
  pages: GscRow[];
  queries: GscRow[];
  /** First and last day in Dates.csv, when the export has it */
  range: { start: string; end: string } | null;
  files: string[];
}

const MAX_ENTRY_BYTES = 200 * 1024 * 1024;

/** Minimal zip reader: stored and deflated entries, which is all Search Console produces. */
export function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  // End of central directory: signature 0x06054b50, within the last 64 KB + 22 bytes.
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip file (no end of central directory)");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("corrupt zip central directory");
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString("utf8");
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue;
    const lNameLen = buf.readUInt16LE(local + 26);
    const lExtraLen = buf.readUInt16LE(local + 28);
    const start = local + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + compSize);
    if (method === 0) out.set(name, Buffer.from(raw));
    // Search Console exports are a few MB at most; the cap stops a crafted zip from filling memory.
    else if (method === 8) out.set(name, inflateRawSync(raw, { maxOutputLength: MAX_ENTRY_BYTES }));
    // Other methods are skipped; Search Console does not use them.
  }
  return out;
}

/** RFC 4180 CSV: quoted fields, doubled quotes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const toNum = (v: string | undefined): number => {
  if (v === undefined) return 0;
  const t = v.trim().replace(/%$/, "").replace(/,/g, "");
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
};

/** Turn a Queries.csv or Pages.csv into rows. Columns are found by name, so order and extra columns do not matter. */
export function rowsFromCsv(text: string): GscRow[] {
  const [head, ...body] = parseCsv(text);
  if (!head) return [];
  const h = head.map((x) => x.trim().toLowerCase());
  const col = (re: RegExp) => h.findIndex((x) => re.test(x));
  const ci = col(/^clicks$/);
  const ii = col(/^impressions$/);
  const ri = col(/^ctr$/);
  const pi = col(/^position$/);
  if (ci < 0 || ii < 0) throw new Error(`not a Search Console export: expected Clicks and Impressions columns, got ${head.join(", ")}`);
  return body.map((r) => {
    const clicks = toNum(r[ci]);
    const impressions = toNum(r[ii]);
    const ctrRaw = ri >= 0 ? r[ri] : undefined;
    // The UI exports "3.2%"; Sheets exports 0.032. Either way, store 0 to 1.
    const ctr = ctrRaw === undefined ? (impressions ? clicks / impressions : 0) : ctrRaw.includes("%") ? toNum(ctrRaw) / 100 : toNum(ctrRaw);
    return { key: r[0].trim(), clicks, impressions, ctr, position: pi >= 0 ? toNum(r[pi]) : 0 };
  });
}

function fromFiles(files: Map<string, string>): GscFileData {
  const find = (re: RegExp) => [...files.entries()].find(([n]) => re.test(basename(n)))?.[1];
  const pagesCsv = find(/^pages\.csv$/i);
  const queriesCsv = find(/^queries\.csv$/i);
  if (!pagesCsv && !queriesCsv) throw new Error(`no Pages.csv or Queries.csv in the Search Console export (found: ${[...files.keys()].join(", ") || "nothing"})`);
  let range: GscFileData["range"] = null;
  const dates = find(/^dates\.csv$/i);
  if (dates) {
    const ds = parseCsv(dates)
      .slice(1)
      .map((r) => r[0]?.trim())
      .filter((d): d is string => /^\d{4}-\d{2}-\d{2}$/.test(d ?? ""))
      .sort();
    if (ds.length) range = { start: ds[0], end: ds[ds.length - 1] };
  }
  return { pages: pagesCsv ? rowsFromCsv(pagesCsv) : [], queries: queriesCsv ? rowsFromCsv(queriesCsv) : [], range, files: [...files.keys()] };
}

/** Load a Search Console export from a .zip, a folder, or a single CSV. */
export function readGscExport(path: string): GscFileData {
  if (!existsSync(path)) throw new Error(`Search Console export not found: ${path}`);
  const files = new Map<string, string>();
  if (statSync(path).isDirectory()) {
    for (const f of readdirSync(path)) if (/\.csv$/i.test(f)) files.set(f, readFileSync(join(path, f), "utf8"));
  } else if (/\.zip$/i.test(path)) {
    for (const [n, b] of unzip(readFileSync(path))) if (/\.csv$/i.test(n)) files.set(n, b.toString("utf8"));
  } else {
    const text = readFileSync(path, "utf8");
    // A lone CSV: decide pages or queries from the first column heading.
    const first = (parseCsv(text)[0]?.[0] ?? "").toLowerCase();
    files.set(/page|url/.test(first) ? "Pages.csv" : "Queries.csv", text);
  }
  return fromFiles(files);
}
