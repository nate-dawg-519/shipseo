import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { init, loadConfig, renderWorkflow, CONFIG_FILE, WORKFLOW_FILE } from "../src/config.js";
import { badSite } from "./fixtures/sites.js";
import { serve } from "./helpers/server.js";

const run = promisify(execFile);
const tmp = () => mkdtempSync(join(tmpdir(), "shipseo-init-"));

describe("shipseo init", () => {
  it("writes the config and the workflow with the url filled in", () => {
    const dir = tmp();
    const r = init({ dir, url: "example.com/", failOn: "high", profile: "news" });
    expect(r.written.sort()).toEqual([CONFIG_FILE, WORKFLOW_FILE].sort());
    expect(r.skipped).toEqual([]);
    const cfg = JSON.parse(readFileSync(join(dir, CONFIG_FILE), "utf8"));
    expect(cfg).toEqual({ url: "https://example.com", profile: "news", failOn: "high", max: 500 });
    const wf = readFileSync(join(dir, WORKFLOW_FILE), "utf8");
    expect(wf).toContain('url: "https://example.com"');
    expect(wf).toContain("fail-on: high");
    expect(wf).toMatch(/uses: nate-dawg-519\/shipseo@v\d+\.\d+\.\d+/);
    expect(wf).not.toContain("checkout@v4");
  });

  it("never overwrites without --force, and merges into an existing config", () => {
    const dir = tmp();
    init({ dir, url: "https://a.example" });
    const r = init({ dir, url: "https://b.example" });
    expect(r.written).toEqual([]);
    expect(r.skipped.sort()).toEqual([CONFIG_FILE, WORKFLOW_FILE].sort());
    expect(loadConfig(dir).url).toBe("https://a.example");

    const forced = init({ dir, url: "https://b.example", force: true, workflow: false });
    expect(forced.written).toEqual([CONFIG_FILE]);
    expect(loadConfig(dir).url).toBe("https://b.example");
    expect(readFileSync(join(dir, WORKFLOW_FILE), "utf8")).toContain("https://a.example");
  });

  it("--no-workflow writes only the config", () => {
    const dir = tmp();
    const r = init({ dir, url: "https://a.example", workflow: false });
    expect(r.written).toEqual([CONFIG_FILE]);
    expect(existsSync(join(dir, WORKFLOW_FILE))).toBe(false);
  });

  it("loadConfig rejects bad values and ignores unknown keys", () => {
    const dir = tmp();
    writeFileSync(join(dir, CONFIG_FILE), JSON.stringify({ url: "https://a.example", max: 20, profile: "news", nonsense: 1 }));
    expect(loadConfig(dir)).toEqual({ url: "https://a.example", max: 20, profile: "news" });
    writeFileSync(join(dir, CONFIG_FILE), JSON.stringify({ max: "lots" }));
    expect(() => loadConfig(dir)).toThrow(/max must be a number/);
    writeFileSync(join(dir, CONFIG_FILE), "{not json");
    expect(() => loadConfig(dir)).toThrow(/not valid JSON/);
    expect(loadConfig(join(dir, "missing"))).toEqual({});
  });

  it("renderWorkflow includes max only when set", () => {
    expect(renderWorkflow({})).not.toContain("max:");
    expect(renderWorkflow({ max: 50 })).toContain('max: "50"');
  });

  it("the CLI takes url, max and out from .shipseo.json, and flags win", async () => {
    const site = await serve(badSite);
    const dir = tmp();
    try {
      await run("node", [join(process.cwd(), "dist/cli.js"), "init", site.origin, "--max", "5", "--no-workflow"], { cwd: dir });
      expect(loadConfig(dir)).toEqual({ url: site.origin, max: 5, failOn: "critical" });

      await run("node", [join(process.cwd(), "dist/cli.js"), "check", "--quiet"], { cwd: dir });
      const r = JSON.parse(readFileSync(join(dir, "shipseo", "before.json"), "utf8"));
      expect(r.context.origin).toBe(site.origin);
      expect(r.context.crawl.max).toBe(5);

      await run("node", [join(process.cwd(), "dist/cli.js"), "check", "--quiet", "--max", "3", "--out", "elsewhere"], { cwd: dir });
      const r2 = JSON.parse(readFileSync(join(dir, "elsewhere", "before.json"), "utf8"));
      expect(r2.context.crawl.max).toBe(3);

      const noUrl = await run("node", [join(process.cwd(), "dist/cli.js"), "check"], { cwd: tmp() }).then(
        () => "",
        (e: { stderr: string }) => e.stderr,
      );
      expect(noUrl).toMatch(/shipseo init/);
    } finally {
      await site.close();
    }
  }, 60000);
});
