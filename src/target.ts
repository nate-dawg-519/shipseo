import { isIP } from "node:net";

/** Something a person typed that cannot be checked. The message is written for them. */
export class InputError extends Error {}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

/** Turn what the visitor typed into a start URL, or explain why not. */
export function normaliseTarget(input: unknown, allowPrivate = false): { url: string; site: string; host: string } {
  if (typeof input !== "string" || !input.trim()) throw new InputError("Enter the address of a site, such as example.com.");
  let raw = input.trim();
  if (raw.length > 2048) throw new InputError("That address is too long.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new InputError("That does not look like a web address.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new InputError("Only http and https addresses can be checked.");
  if (u.username || u.password) throw new InputError("Remove the user name or password from the address.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!allowPrivate) {
    if (u.port) throw new InputError("Only the standard ports (80 and 443) can be checked.");
    if (isIP(host)) throw new InputError("Enter a domain name rather than an IP address.");
    if (!host.includes(".") || host.endsWith(".")) throw new InputError("Enter a full domain name, such as example.com.");
    if (/(^|\.)(localhost|local|internal|intranet|lan|home\.arpa|corp)$/.test(host)) throw new InputError("Only public websites can be checked.");
  }
  u.hash = "";
  // site keys the cache and the in-flight crawls; it includes a port only in local testing, where ports are allowed.
  return { url: u.toString(), site: bare(host) + (u.port ? `:${u.port}` : ""), host: bare(host) };
}
