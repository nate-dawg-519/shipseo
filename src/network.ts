import { BlockList, isIP } from "node:net";
import { lookup } from "node:dns/promises";

/**
 * The network boundary. Every outbound request ShipSEO makes goes through `guardedFetch`,
 * which refuses any host that is not on the allowlist. The allowlist is the target site
 * plus providers the user explicitly connected. Nothing else, ever.
 *
 * This is what lets the README say "nothing leaves your machine" and mean it.
 */

export class HostNotAllowedError extends Error {
  constructor(public readonly url: string, public readonly allowed: string[]) {
    super(`Refused request to ${url}: host is not the target site or a connected provider (allowed: ${allowed.join(", ") || "none"})`);
    this.name = "HostNotAllowedError";
  }
}

/** A request refused because the host resolves to a loopback, private, link-local or metadata address. */
export class PrivateAddressError extends HostNotAllowedError {
  constructor(url: string, public readonly address: string) {
    super(url, []);
    this.message = `Refused request to ${url}: it resolves to ${address}, a private or internal address. Pass the address itself as the site (or --base) to check a local build`;
    this.name = "PrivateAddressError";
  }
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

/** Loopback, private, carrier-grade NAT, link-local (cloud metadata), benchmark, multicast and reserved ranges. */
const INTERNAL = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const)
  INTERNAL.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const)
  INTERNAL.addSubnet(net, prefix, "ipv6");

/** True for an IP address that is not on the public internet. IPv4-mapped IPv6 (::ffff:10.0.0.1) is unwrapped first. */
export function isInternalAddress(address: string): boolean {
  let a = address.replace(/^\[|\]$/g, "");
  const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) a = mapped[1];
  const kind = isIP(a);
  if (kind === 4) return INTERNAL.check(a, "ipv4");
  if (kind === 6) return INTERNAL.check(a, "ipv6");
  return false;
}

export interface NetworkPolicyOptions {
  /** Let any allowed host resolve to a private address. Off by default; tests and fully local setups turn it on. */
  allowPrivate?: boolean;
}

export class NetworkPolicy {
  private hosts = new Set<string>();
  /** Hosts the user named (the site, --base, a provider override). These may be private: the user asked for them. */
  private trusted = new Set<string>();
  /** Hosts that were let in for one purpose only (an off-site sitemap). Listed in the report, not allowed for pages. */
  private scoped = new Set<string>();
  private verdicts = new Map<string, string | null>();
  private readonly allowPrivate: boolean;
  /** Every host that was refused, for the report and for tests */
  readonly refused: string[];
  /** Request count per host, for the report and for provider cost estimates */
  readonly counts: Map<string, number>;

  constructor(hosts: string[] = [], opts: NetworkPolicyOptions = {}, shared?: { refused: string[]; counts: Map<string, number> }) {
    this.allowPrivate = Boolean(opts.allowPrivate);
    this.refused = shared?.refused ?? [];
    this.counts = shared?.counts ?? new Map();
    for (const h of hosts) this.allow(h);
  }

  /** Allow a hostname. Accepts a hostname or a URL; www. and non-www are treated as the same host. */
  allow(hostOrUrl: string): void {
    this.hosts.add(bare(hostOf(hostOrUrl)));
  }

  /** Allow a host the user named themselves. It may resolve to a private address, such as a local build. */
  trust(hostOrUrl: string): void {
    const h = bare(hostOf(hostOrUrl));
    this.hosts.add(h);
    this.trusted.add(h);
  }

  /**
   * A policy that also allows one more host, for one job (fetching a sitemap that lives on a CDN). It shares this
   * policy's counters, so the host shows in the report, but the host is never added here, so pages cannot use it.
   */
  scopedTo(hostOrUrl: string): NetworkPolicy {
    const child = new NetworkPolicy([], { allowPrivate: this.allowPrivate }, { refused: this.refused, counts: this.counts });
    for (const h of this.hosts) child.hosts.add(h);
    for (const h of this.trusted) child.trusted.add(h);
    child.verdicts = this.verdicts;
    const extra = bare(hostOf(hostOrUrl));
    child.hosts.add(extra);
    this.scoped.add(extra);
    return child;
  }

  allowed(): string[] {
    // A sitemap-only host is listed once it was actually contacted.
    return [...new Set([...this.hosts, ...[...this.scoped].filter((h) => this.counts.has(h))])].sort();
  }

  isAllowed(url: string): boolean {
    try {
      const h = bare(new URL(url).hostname);
      for (const a of this.hosts) if (h === a || h.endsWith("." + a)) return true;
      return false;
    } catch {
      return false;
    }
  }

  check(url: string): void {
    if (!this.isAllowed(url)) {
      this.refused.push(url);
      throw new HostNotAllowedError(url, this.allowed());
    }
  }

  /** Count a request that passed every check. */
  count(url: string): void {
    const h = bare(new URL(url).hostname);
    this.counts.set(h, (this.counts.get(h) ?? 0) + 1);
  }

  /**
   * Refuse a host that resolves to an internal address, unless the user named that host. This stops a site's
   * robots.txt, sitemap, redirect or DNS from steering requests at the machine's own network or a cloud metadata service.
   * The answer is cached per host for the run.
   */
  async checkAddress(url: string): Promise<void> {
    if (this.allowPrivate) return;
    const hostname = new URL(url).hostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (this.trusted.has(bare(hostname))) return;
    let verdict = this.verdicts.get(hostname);
    if (verdict === undefined) {
      verdict = null;
      if (isIP(hostname)) {
        if (isInternalAddress(hostname)) verdict = hostname;
      } else {
        try {
          const addrs = await lookup(hostname, { all: true, verbatim: true });
          verdict = addrs.find((a) => isInternalAddress(a.address))?.address ?? null;
        } catch {
          verdict = null; // DNS failure: let fetch report it the usual way
        }
      }
      this.verdicts.set(hostname, verdict);
    }
    if (verdict) {
      this.refused.push(url);
      throw new PrivateAddressError(url, verdict);
    }
  }
}

function hostOf(hostOrUrl: string): string {
  try {
    if (/^https?:\/\//i.test(hostOrUrl)) return new URL(hostOrUrl).hostname;
  } catch {
    /* keep as given */
  }
  return hostOrUrl;
}

/** fetch that refuses hosts outside the policy, and internal addresses the user did not name. Same signature as fetch. */
export function guardedFetch(policy: NetworkPolicy): typeof fetch {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    policy.check(url);
    await policy.checkAddress(url);
    policy.count(url);
    try {
      return await fetch(input, init);
    } catch (e) {
      // Node's fetch caps response headers at 16 KB. Some sites (large CSP and cookie headers) exceed it and
      // would read as dead. Fall back to node:http(s) with a bigger cap for that one request; the policy check above still applies.
      if (errorCode(e) === "UND_ERR_HEADERS_OVERFLOW") return bigHeaderFetch(url, init);
      throw e;
    }
  };
}

function errorCode(e: unknown): string | undefined {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.cause?.code ?? err?.code;
}

const BIG_HEADER_BYTES = 512 * 1024;

/** A minimal fetch over node:http(s) that tolerates large response headers. Never follows redirects. */
async function bigHeaderFetch(url: string, init?: RequestInit): Promise<Response> {
  const [{ request: httpRequest }, { request: httpsRequest }, { Readable }] = await Promise.all([import("node:http"), import("node:https"), import("node:stream")]);
  const u = new URL(url);
  const headers: Record<string, string> = {};
  if (init?.headers) new Headers(init.headers).forEach((v, k) => (headers[k] = v));
  return new Promise<Response>((resolve, reject) => {
    const req = (u.protocol === "https:" ? httpsRequest : httpRequest)(
      u,
      { method: init?.method ?? "GET", headers, maxHeaderSize: BIG_HEADER_BYTES },
      (res) => {
        const h = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (v === undefined) continue;
          if (Array.isArray(v)) for (const x of v) h.append(k, x);
          else h.set(k, v);
        }
        const status = res.statusCode ?? 0;
        const body = status === 204 || status === 304 ? null : (Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>);
        resolve(new Response(body, { status, statusText: res.statusMessage ?? "", headers: h }));
      },
    );
    req.on("error", reject);
    const signal = init?.signal;
    if (signal) {
      if (signal.aborted) req.destroy(abortError());
      else signal.addEventListener("abort", () => req.destroy(abortError()), { once: true });
    }
    req.end();
  });
}

function abortError(): Error {
  const e = new Error("This operation was aborted");
  e.name = "AbortError";
  return e;
}

/**
 * Patterns that look like credentials. Used to scrub anything we write to disk or print.
 * Tuned on real sites: a URL slug such as /keegan-michael-key-interview/ or a JSON map entry
 * "…/api-token": 200 must survive, and the output must stay valid JSON.
 */
const SECRET_PATTERNS: RegExp[] = [
  // prefixed opaque tokens: sk_live_…, ghp_…, key_…; the tail has no hyphens and at least one digit
  /\b(sk|pk|rk|key|token|api[_-]?key|secret|bearer)[_-](?=[A-Za-z0-9_]*\d)[A-Za-z0-9_]{16,}\b/g,
  // key: value / key=value, where the value is credential-shaped: 8+ chars, at least one digit, not a number
  /\b(api[_-]?key|token|secret|password|authorization)(["']?\s*[:=]\s*["']?)(?=[A-Za-z0-9_\-.]*\d)(?![0-9.]+(?:[^A-Za-z0-9_\-.]|$))([A-Za-z0-9_\-.]{8,})/gi,
  // query strings: ?key=…&token=…
  /([?&](api[_-]?key|key|token|access_token|auth)=)([^&\s"']+)/gi,
  // Authorization: Bearer <token>
  /(\bbearer\s+)([A-Za-z0-9_\-.=]{16,})/gi,
];

/** Replace anything that looks like a credential with [redacted]. Safe to call on any string before logging or saving. */
export function redact(text: string): string {
  let out = text;
  out = out.replace(SECRET_PATTERNS[1], (_m, k: string, sep: string) => `${k}${sep}[redacted]`);
  out = out.replace(SECRET_PATTERNS[2], (_m, pre: string) => `${pre}[redacted]`);
  out = out.replace(SECRET_PATTERNS[3], (_m, pre: string) => `${pre}[redacted]`);
  out = out.replace(SECRET_PATTERNS[0], "[redacted]");
  return out;
}

/** Names of environment variables ShipSEO reads keys from. Values are never logged. */
export const KEY_ENV_VARS = [
  "SHIPSEO_PAGESPEED_KEY",
  "SHIPSEO_CRUX_KEY",
  "SHIPSEO_GSC_TOKEN",
  "SHIPSEO_GSC_CREDENTIALS",
  "SHIPSEO_DATAFORSEO_LOGIN",
  "SHIPSEO_DATAFORSEO_PASSWORD",
  "SHIPSEO_HAIMAKER_KEY",
  "SHIPSEO_FIRECRAWL_KEY",
] as const;

/** Scrub known key values out of a string, even if they do not look like keys. */
export function redactKnownKeys(text: string, env: NodeJS.ProcessEnv = process.env): string {
  let out = text;
  for (const name of KEY_ENV_VARS) {
    const v = env[name];
    if (v && v.length >= 6) out = out.split(v).join("[redacted]");
  }
  return out;
}
