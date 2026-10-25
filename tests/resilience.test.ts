import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import { audit } from "../src/index.js";

function listen(handler: Parameters<typeof createServer>[1]) {
  const server = createServer(handler);
  return new Promise<{ origin: string; close: () => Promise<void> }>((resolve) =>
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as { port: number }).port;
      resolve({ origin: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(() => r())) });
    }),
  );
}

const PAGE = "<html lang='en'><head><title>A page that recovers after a retry</title></head><body><h1>ok</h1></body></html>";

describe("resilience", () => {
  it("retries once on 429 and honours Retry-After", async () => {
    let hits = 0;
    const started = Date.now();
    const s = await listen((req, res) => {
      if (req.url === "/" && /ShipSEO/.test(req.headers["user-agent"] ?? "")) {
        hits++;
        if (hits === 1) {
          res.writeHead(429, { "retry-after": "1" });
          res.end();
          return;
        }
      }
      res.writeHead(req.url === "/" ? 200 : 404, { "content-type": "text/html" });
      res.end(req.url === "/" ? PAGE : "");
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 3 });
      const home = r.context.pages.find((p) => p.url === s.origin + "/");
      expect(home?.status).toBe(200);
      // reachability probe (429 then 200 on retry) + the page fetch
      expect(hits).toBe(3);
      expect(Date.now() - started).toBeGreaterThanOrEqual(900);
    } finally {
      await s.close();
    }
  }, 15000);

  it("retries once on 503 then reports the status if it persists", async () => {
    let hits = 0;
    const s = await listen((req, res) => {
      if (req.url === "/" && /ShipSEO/.test(req.headers["user-agent"] ?? "")) hits++;
      res.writeHead(503, { "retry-after": "0" });
      res.end();
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 2 });
      // probe + retry, page + retry
      expect(hits).toBe(4);
      expect(r.findings.some((f) => f.id === "http.not-200" && f.data?.status === 503)).toBe(true);
    } finally {
      await s.close();
    }
  }, 15000);

  it("caps oversized bodies instead of hanging", async () => {
    const big = "<html><head><title>Huge page body for the cap test</title></head><body>" + "x".repeat(6 * 1024 * 1024) + "</body></html>";
    const s = await listen((_req, res) => {
      res.writeHead(200, { "content-type": "text/html" });
      res.end(big);
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 1 });
      const home = r.context.pages[0];
      expect(home.status).toBe(200);
      expect(home.htmlBytes).toBeLessThanOrEqual(5 * 1024 * 1024);
      expect(home.error).toMatch(/truncated/);
      expect(home.title).toBe("Huge page body for the cap test");
    } finally {
      await s.close();
    }
  }, 20000);

  it("serialises requests when a delay is set", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const s = await listen((req, res) => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      setTimeout(() => {
        inFlight--;
        if (req.url === "/sitemap.xml") {
          res.writeHead(200, { "content-type": "application/xml" });
          res.end(`<urlset>${["/", "/a/", "/b/", "/c/"].map((u) => `<url><loc>${s.origin}${u}</loc></url>`).join("")}</urlset>`);
          return;
        }
        res.writeHead(200, { "content-type": "text/html" });
        res.end(PAGE.replace("A page", `Page ${req.url}`));
      }, 50);
    });
    try {
      await audit({ url: s.origin + "/", max: 10, delayMs: 20 });
      expect(maxInFlight).toBe(1);
    } finally {
      await s.close();
    }
  }, 20000);

  it("times out a body that stalls after headers", async () => {
    const s = await listen((req, res) => {
      res.writeHead(200, { "content-type": "text/html" });
      res.write("<html><head><title>Stalling page that never finishes</title></head><body>");
      // never end
      void req;
    });
    try {
      const started = Date.now();
      // Headers arrive, so the origin is reachable; the body deadline must still fire.
      const r = await audit({ url: s.origin + "/", max: 1, timeoutMs: 1500 });
      const home = r.context.pages[0];
      expect(home.status).toBe(0);
      expect(home.error).toMatch(/timeout/);
      expect(Date.now() - started).toBeLessThan(10000);
    } finally {
      s.close().catch(() => {});
    }
  }, 15000);
});
