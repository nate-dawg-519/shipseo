import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { CrawlMeta, Finding, Platform } from "../src/index.js";

/** What a finished check keeps: enough to explain a fix and to check the same pages again, never the page content. */
export interface SavedCheck {
  version: 1;
  id: string;
  /** Host without www, the key for "the last check of this site" */
  site: string;
  /** Start address of the check */
  url: string;
  origin: string;
  finishedAt: string;
  pages: { url: string; requestedUrl: string; title?: string }[];
  pageCount: number;
  platform: Platform | null;
  seoPlugin: string | null;
  headlines: { blocked: string | null; fewPages: string | null };
  crawl: Pick<CrawlMeta, "hitMax" | "max" | "sitemapTotal" | "timeLimitHit" | "sitemapUnfinished" | "linkCheckAborted" | "robotsSkipped">;
  findings: Finding[];
}

const ID = /^chk_[0-9a-f]{12}$/;

export function newId(): string {
  return `chk_${randomBytes(6).toString("hex")}`;
}

export function defaultDir(env: NodeJS.ProcessEnv = process.env): string {
  return env.SHIPSEO_MCP_DIR || join(homedir(), ".shipseo", "checks");
}

/**
 * Past checks, one JSON file each, in a folder on the user's own computer. A check that cannot be saved (a full or
 * read-only disk) still works until the server stops, because everything is held in memory as well.
 */
export class CheckStore {
  private memory = new Map<string, SavedCheck>();

  constructor(
    private readonly dir: string,
    /** Checks kept per site, and in total. The oldest go first. */
    private readonly keep = { perSite: 5, total: 50 },
    private readonly log: (line: string) => void = () => {},
  ) {}

  save(check: SavedCheck): void {
    this.memory.set(check.id, check);
    try {
      mkdirSync(this.dir, { recursive: true, mode: 0o700 });
      const path = this.path(check.id);
      // Written beside the final name first, so a crash cannot leave half a file.
      writeFileSync(`${path}.tmp`, JSON.stringify(check), { mode: 0o600 });
      renameSync(`${path}.tmp`, path);
    } catch (e) {
      this.log(`could not save ${check.id}: ${(e as Error).message}`);
    }
    this.prune();
  }

  get(id: string): SavedCheck | undefined {
    // Ids come from the AI. Only the exact shape we mint ever becomes part of a file name.
    if (!ID.test(id)) return undefined;
    return this.memory.get(id) ?? this.read(id);
  }

  /** The newest check of this address, or failing that of anywhere on the same site. */
  latest(site: string, url: string): SavedCheck | undefined {
    const ofSite = this.all().filter((c) => c.site === site);
    return ofSite.find((c) => c.url === url) ?? ofSite[0];
  }

  /** Newest first. */
  private all(): SavedCheck[] {
    const byId = new Map(this.memory);
    try {
      for (const f of readdirSync(this.dir)) {
        const id = f.replace(/\.json$/, "");
        if (!f.endsWith(".json") || !ID.test(id) || byId.has(id)) continue;
        const c = this.read(id);
        if (c) byId.set(id, c);
      }
    } catch {
      /* no folder yet */
    }
    return [...byId.values()].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  }

  private prune(): void {
    const perSite = new Map<string, number>();
    this.all().forEach((c, i) => {
      const n = (perSite.get(c.site) ?? 0) + 1;
      perSite.set(c.site, n);
      if (i < this.keep.total && n <= this.keep.perSite) return;
      this.memory.delete(c.id);
      try {
        rmSync(this.path(c.id), { force: true });
      } catch (e) {
        this.log(`could not remove ${c.id}: ${(e as Error).message}`);
      }
    });
  }

  private read(id: string): SavedCheck | undefined {
    try {
      const c = JSON.parse(readFileSync(this.path(id), "utf8")) as SavedCheck;
      return c?.version === 1 && c.id === id && Array.isArray(c.findings) && Array.isArray(c.pages) ? c : undefined;
    } catch {
      return undefined;
    }
  }

  private path(id: string): string {
    return join(this.dir, `${id}.json`);
  }
}
