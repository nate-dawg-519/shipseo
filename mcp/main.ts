import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { Jobs } from "./jobs.js";
import { buildServer } from "./server.js";
import { CheckStore, defaultDir } from "./store.js";

// stdout carries the protocol, so anything for a person goes to stderr.
const log = (line: string) => process.stderr.write(`shipseo mcp: ${line}\n`);

const number = (v: string | undefined, fallback: number) => (v && Number(v) > 0 ? Number(v) : fallback);

const store = new CheckStore(defaultDir(), undefined, log);
const jobs = new Jobs(store, {
  allowLocal: /^(1|true)$/i.test(process.env.SHIPSEO_MCP_ALLOW_LOCAL ?? ""),
  timeLimitMs: 5 * 60 * 1000,
  maxRunning: 2,
});

serveStdio(() => buildServer({ jobs, store, waitMs: number(process.env.SHIPSEO_MCP_WAIT_MS, 40_000), log }), { onerror: (e) => log(e.message) });

// The AI app has closed. Do not leave a check running behind it.
process.stdin.on("end", () => {
  jobs.stopAll();
  setTimeout(() => process.exit(0), 200).unref();
});
