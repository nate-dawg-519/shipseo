import { describe, expect, it } from "vitest";
import { audit, renderReport } from "../src/index.js";
import { fetchErrorText } from "../src/crawler.js";
import { LOCAL_BUSINESS_TYPES, ORGANIZATION_TYPES, SERVICE_TYPES } from "../src/checks/schema-types.js";
import type { CrawlResult } from "../src/index.js";
import { page, serve, type Site } from "./helpers/server.js";

/** A two-page trades site whose home page carries the given JSON-LD. */
function site(origin: string, jsonLd: unknown): Site {
  const ld = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
  return {
    "/robots.txt": { body: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n` },
    "/sitemap.xml": {
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/about/</loc></url></urlset>`,
    },
    "/": { body: page({ title: "Emergency plumber in Leeds, 24 hours | Smith Plumbing", canonical: `${origin}/`, links: ["/about/"] }).replace("</head>", `${ld}</head>`) },
    "/about/": { body: page({ title: "About Smith Plumbing, a family firm in Leeds | Smith", canonical: `${origin}/about/`, links: ["/"] }) },
  };
}

async function check(jsonLd: unknown): Promise<CrawlResult> {
  const s = await serve((origin) => site(origin, jsonLd));
  try {
    return await audit({ url: s.origin + "/", max: 10 });
  } finally {
    await s.close();
  }
}
const ids = (r: CrawlResult) => r.findings.map((f) => f.id);

describe("schema.org types used by small businesses", () => {
  it("knows the LocalBusiness subtypes trades and shops use", () => {
    for (const t of ["Plumber", "Electrician", "RoofingContractor", "HousePainter", "Locksmith", "Bakery", "CafeOrCoffeeShop", "BarOrPub", "Florist", "NailSalon", "ProfessionalService", "LegalService", "AccountingService", "HomeAndConstructionBusiness"])
      expect(LOCAL_BUSINESS_TYPES.has(t), t).toBe(true);
    for (const t of ["Corporation", "NGO", "SportsTeam", "EducationalOrganization"]) expect(ORGANIZATION_TYPES.has(t), t).toBe(true);
    for (const t of ["ProfessionalService", "LegalService", "FinancialService", "EmergencyService"]) expect(SERVICE_TYPES.has(t), t).toBe(false);
    expect(SERVICE_TYPES.has("Service")).toBe(true);
  });

  it("counts a Plumber, a Bakery or a café as the home page's organisation", async () => {
    for (const type of ["Plumber", "Bakery", "CafeOrCoffeeShop", "https://schema.org/Electrician"]) {
      const r = await check({ "@context": "https://schema.org", "@type": type, name: "Smith", url: "https://example.com/", telephone: "+44 113 000 0000", address: { "@type": "PostalAddress", streetAddress: "1 High St" }, openingHours: "Mo-Fr 08:00-17:00", sameAs: ["https://www.facebook.com/example"] });
      expect(ids(r), type).not.toContain("schema.home-missing-org");
    }
  });

  it("checks a ProfessionalService as a local business, not as a Service offer", async () => {
    const r = await check({ "@context": "https://schema.org", "@type": "ProfessionalService", name: "Smith Accounts", url: "https://example.com/" });
    expect(ids(r)).not.toContain("schema.service-incomplete");
    const lb = r.findings.find((f) => f.id === "schema.localbusiness-incomplete");
    expect(lb?.data?.missing).toEqual(["address", "telephone", "openingHoursSpecification"]);
  });

  it("still checks a real Service node", async () => {
    const r = await check({ "@context": "https://schema.org", "@type": "Service", name: "Boiler servicing" });
    expect(r.findings.find((f) => f.id === "schema.service-incomplete")?.data?.missing).toEqual(["description", "provider", "areaServed"]);
  });
});

describe("a failed request never crashes the run", () => {
  it("turns odd error codes into text", () => {
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { code: 0 } }), 15000)).toBe("fetch failed");
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { code: 0, message: "" } }), 15000)).toBe("fetch failed");
    expect(fetchErrorText({ cause: { code: 0 } }, 15000)).toBe("fetch failed");
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } }), 15000)).toBe("ECONNRESET");
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { errors: [{ code: 0 }, { code: "ETIMEDOUT" }] } }), 15000)).toBe("ETIMEDOUT");
    expect(fetchErrorText(Object.assign(new Error("x"), { name: "AbortError" }), 15000)).toBe("timeout after 15000ms");
    expect(fetchErrorText(undefined, 15000)).toBe("fetch failed");
  });
});

describe("report platform line", () => {
  it("names the website builder, not the generator's first word", async () => {
    const s = await serve((origin) => {
      const base = site(origin, { "@context": "https://schema.org", "@type": "Plumber", name: "Smith" });
      const gd = (b: string) => b.replace("</head>", `<meta name="generator" content="Starfield Technologies; Go Daddy Website Builder 8.0.0000"><link rel="stylesheet" href="https://img1.wsimg.com/blobby/go/site.css"></head>`);
      return { ...base, "/": { body: gd(base["/"].body as string) }, "/about/": { body: gd(base["/about/"].body as string) } };
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 10 });
      const md = renderReport(r);
      expect(md).toContain("- Platform: GoDaddy Website Builder");
      expect(md).not.toContain("Platform: Starfield");
    } finally {
      await s.close();
    }
  });
});

/** Both pages carry the same JSON-LD, as a builder's site-wide block would. */
async function checkBoth(jsonLd: unknown, path = "/about/"): Promise<CrawlResult> {
  const ld = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
  const s = await serve((origin) => {
    const base = site(origin, jsonLd);
    return { ...base, [path]: { body: (base["/about/"].body as string).replace("</head>", `${ld}</head>`) } };
  });
  try {
    return await audit({ url: s.origin + "/", max: 10 });
  } finally {
    await s.close();
  }
}

describe("findings from one site-wide block", () => {
  it("reports a LocalBusiness block printed on every page once, with the page count", async () => {
    const r = await checkBoth({ "@context": "https://schema.org", "@type": "LocalBusiness", name: "Bean Co", address: { "@type": "PostalAddress", streetAddress: "1 Mill Lane" }, openingHours: "Mo-Sa 08:00-16:00" });
    const fs = r.findings.filter((f) => f.id === "schema.localbusiness-incomplete");
    expect(fs).toHaveLength(1);
    expect(new URL(fs[0].url).pathname).toBe("/");
    expect(fs[0].data?.pages).toBe(2);
    expect(fs[0].evidence).toContain("on 2 crawled pages");
  });
});

describe("Shopify ProductGroup", () => {
  it("reads price and stock from the variants, as Google documents", async () => {
    const group = {
      "@context": "https://schema.org",
      "@type": "ProductGroup",
      name: "House espresso blend",
      productGroupID: "123",
      hasVariant: [{ "@type": "Product", name: "House espresso blend 250g", image: "https://example.com/a.jpg", offers: { "@type": "Offer", price: "9.50", priceCurrency: "GBP", availability: "https://schema.org/InStock" } }],
    };
    const r = await checkBoth(group, "/about/");
    expect(ids(r)).not.toContain("schema.product-incomplete");
    const bare = await checkBoth({ ...group, hasVariant: [{ "@type": "Product", name: "250g" }] });
    expect(bare.findings.find((f) => f.id === "schema.product-incomplete")?.severity).toBe("medium");
  });
});
