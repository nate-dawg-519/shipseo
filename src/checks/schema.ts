import type { Check, Finding } from "../types.js";
import { finding, pageFinding, htmlPages, indexablePages, isHome } from "./helpers.js";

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

function nodesIn(parsed: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (o["@type"]) out.push(o);
      if (Array.isArray(o["@graph"])) walk(o["@graph"]);
    }
  };
  walk(parsed);
  return out;
}

const typeList = (n: Record<string, unknown>): string[] => {
  const t = n["@type"];
  return typeof t === "string" ? [t] : Array.isArray(t) ? t.filter((x): x is string => typeof x === "string") : [];
};
const isOrg = (t: string) => /^(Organization|LocalBusiness|NewsMediaOrganization|Corporation|Person)$/.test(t) || /Business$|Store$|Organization$/.test(t);
const isArticle = (t: string) => /^(Article|BlogPosting|NewsArticle|TechArticle|Report|ScholarlyArticle)$/.test(t);
const filled = (v: unknown) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length);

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
  {
    id: "schema.org-no-sameas",
    run(ctx) {
      const home = htmlPages(ctx).find((p) => isHome(p.url, ctx.origin));
      if (!home) return [];
      const orgs = home.jsonLd.flatMap((b) => nodesIn(b.parsed)).filter((n) => typeList(n).some(isOrg));
      if (!orgs.length || orgs.some((n) => filled(n.sameAs))) return [];
      return [
        finding(
          "schema.org-no-sameas",
          "low",
          home.url,
          `${typeList(orgs[0]).join(", ")} structured data on the home page has no sameAs, so search and answer engines cannot tie the site to its other profiles`,
          {
            kind: "schema",
            recipe:
              "Add sameAs with the real URLs of the organisation's own profiles (GitHub, LinkedIn, X, Wikipedia or Wikidata, app stores, package registries). Take them from the footer or ask the owner. Never guess a URL.",
            safe: true,
          },
          "Re-crawl: the home page Organization or Person has a non-empty sameAs",
          { types: typeList(orgs[0]) },
        ),
      ];
    },
  },
  {
    id: "schema.article-incomplete",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of indexablePages(ctx)) {
        const articles = p.jsonLd.flatMap((b) => nodesIn(b.parsed)).filter((n) => typeList(n).some(isArticle));
        for (const a of articles.slice(0, 1)) {
          const missing = ["headline", "datePublished", "dateModified", "author"].filter((k) => !filled(a[k]));
          if (!missing.length) continue;
          out.push(
            pageFinding(
              p,
              "schema.article-incomplete",
              "low",
              `${typeList(a).join(", ")} structured data is missing ${missing.join(", ")}: answer engines weigh who wrote a page and how fresh it is`,
              {
                kind: "schema",
                recipe:
                  "Fill the missing properties from what the page already shows: headline from the h1, author as a Person with name and url, datePublished and dateModified in ISO 8601 from the CMS. If the page shows no date or author, ask the owner rather than invent one.",
                safe: true,
              },
              "Re-crawl: the Article node has headline, datePublished, dateModified and author",
              { missing },
            ),
          );
        }
      }
      return out;
    },
  },
];
