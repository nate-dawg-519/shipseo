import type { Check, Finding } from "../types.js";
import { finding, pageFinding, htmlPages, isHome } from "./helpers.js";

function typesIn(parsed: unknown): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      const t = o["@type"];
      if (typeof t === "string") out.push(t);
      if (Array.isArray(t)) out.push(...t.filter((x): x is string => typeof x === "string"));
      if (Array.isArray(o["@graph"])) walk(o["@graph"]);
    }
  };
  walk(parsed);
  return out;
}

export const schemaChecks: Check[] = [
  {
    id: "schema.invalid-json",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        p.jsonLd.forEach((b, i) => {
          if (b.parsed !== null) return;
          out.push(
            pageFinding(
            p,
            "schema.invalid-json",
            "high",
              `JSON-LD block ${i + 1} does not parse: ${b.error}`,
              { kind: "schema", recipe: "Fix the JSON (trailing commas, unescaped quotes, HTML entities). Validate with JSON.parse before shipping.", safe: true },
              "Re-crawl: every application/ld+json block parses",
              { snippet: b.raw.slice(0, 200) },
            ),
          );
        });
      }
      return out;
    },
  },
  {
    id: "schema.missing-context",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        p.jsonLd.forEach((b, i) => {
          if (b.parsed === null) return;
          const nodes = Array.isArray(b.parsed) ? b.parsed : [b.parsed];
          const missing = nodes.some((n) => n && typeof n === "object" && !("@context" in (n as object)));
          if (!missing) return;
          out.push(
            pageFinding(
            p,
            "schema.missing-context",
            "medium",
              `JSON-LD block ${i + 1} has no @context`,
              { kind: "schema", recipe: 'Add "@context": "https://schema.org" to the top-level object.', safe: true },
              "Re-crawl: every JSON-LD top-level object has @context",
            ),
          );
        });
      }
      return out;
    },
  },
  {
    id: "schema.home-missing-org",
    run(ctx) {
      const home = htmlPages(ctx).find((p) => isHome(p.url, ctx.origin));
      if (!home) return [];
      const types = home.jsonLd.flatMap((b) => typesIn(b.parsed));
      if (types.some((t) => /^(Organization|WebSite|LocalBusiness|NewsMediaOrganization|Corporation|Person)$/.test(t) || /Business$|Store$|Organization$/.test(t))) return [];
      return [
        finding(
          "schema.home-missing-org",
          "low",
          home.url,
          `Home page has no Organization or WebSite structured data${types.length ? ` (found: ${types.join(", ")})` : ""}`,
          {
            kind: "schema",
            recipe: "Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.",
            safe: true,
          },
          "Re-crawl: home page JSON-LD includes Organization or WebSite",
          { types },
        ),
      ];
    },
  },
];
