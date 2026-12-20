import * as cheerio from "cheerio";
import { detectPlatform, detectSeoPlugin } from "./platform.js";
import type { JsonLdBlock, PageData } from "./types.js";

export function normaliseUrl(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

export function sameSite(url: string, origin: string): boolean {
  try {
    const a = new URL(url);
    const b = new URL(origin);
    const strip = (h: string) => h.replace(/^www\./, "");
    return strip(a.hostname) === strip(b.hostname) && a.port === b.port;
  } catch {
    return false;
  }
}

const ASSET_RE = /\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|json|xml|pdf|zip|mp4|mp3|woff2?|ttf|eot|txt)(\?.*)?$/i;

export function looksLikeAsset(url: string): boolean {
  try {
    return ASSET_RE.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

/** Google Maps and Business Profile addresses, as links or embedded maps. */
const MAPS_LINK = /^(?:https?:)?\/\/(?:(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|business\.google\.com|share\.google|g\.co\/kgs)/i;
/** UK numbers (01, 02, 03, 07, 08, +44) with the usual spacing. Other countries are matched only in +CC form. */
const PHONE = /(?:\+44\s?(?:\(0\)\s?)?|\b0)(?:1\d{2,4}|2\d|3\d{2}|7\d{3}|8\d{2})[\s-]?\d{3,4}[\s-]?\d{3,4}\b|\+(?!44)[1-9]\d{0,2}[\s-]?\(?\d{1,4}\)?(?:[\s-]?\d{2,4}){2,4}\b/g;
/** A full UK postcode, as written on a page. */
const POSTCODE = /\b(?:GIR ?0AA|[A-PR-UWYZ](?:\d[\dA-HJKPSTUW]?|[A-HK-Y]\d[\dABEHMNPRV-Y]?) ?\d[ABD-HJLNP-UW-Z]{2})\b/g;
const DAY = "(?:mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)";
const HOURS = new RegExp(`\\b${DAY}\\b[^.\\d]{0,30}\\d{1,2}(?:[:.]\\d{2})?\\s?(?:am|pm)?\\s?(?:-|–|to)\\s?\\d{1,2}|opening (?:hours|times)|open (?:daily|7 days)|24\\s?(?:hours|hrs|\\/7)`, "i");

/** What a local customer looks for on a page: a phone number, an address, opening hours, a way to tap to call and a map. */
export function readLocal(text: string, tel: boolean, mapsLink: boolean, siteName: string | null): NonNullable<PageData["local"]> {
  const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim()))].slice(0, 5);
  return {
    phones: uniq(text.match(PHONE) ?? []),
    postcodes: uniq(text.match(POSTCODE) ?? []),
    hours: HOURS.test(text),
    tel,
    mapsLink,
    lorem: /\blorem ipsum\b/i.test(text),
    siteName,
  };
}

export function parsePage(html: string, finalUrl: string): Omit<
  PageData,
  "url" | "requestedUrl" | "status" | "redirectChain" | "contentType" | "fetchMs" | "xRobotsTag" | "inSitemap" | "htmlBytes"
> {
  const $ = cheerio.load(html);

  const text = (sel: string) => {
    const t = $(sel).first().text().trim();
    return t.length ? t : null;
  };
  const attr = (sel: string, name: string) => {
    const v = $(sel).first().attr(name);
    return v !== undefined && v.trim().length ? v.trim() : null;
  };

  const jsonLd: JsonLdBlock[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).text().trim();
    try {
      jsonLd.push({ raw, parsed: JSON.parse(raw) });
    } catch (e) {
      jsonLd.push({ raw, parsed: null, error: (e as Error).message });
    }
  });

  const internal = new Set<string>();
  let external = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (/^(mailto:|tel:|javascript:|#)/i.test(href)) return;
    const abs = normaliseUrl(href, finalUrl);
    if (!abs) return;
    // Cloudflare email obfuscation and similar edge endpoints are not pages.
    if (/\/cdn-cgi\//.test(abs)) return;
    if (sameSite(abs, finalUrl)) internal.add(abs);
    else external++;
  });

  const missingAlt: string[] = [];
  const missingDimensions: string[] = [];
  let imagesTotal = 0;
  $("img").each((_, el) => {
    imagesTotal++;
    const src = $(el).attr("src") ?? $(el).attr("data-src") ?? "(no src)";
    const alt = $(el).attr("alt");
    if (alt === undefined) missingAlt.push(src);
    const style = $(el).attr("style") ?? "";
    const sized = ($(el).attr("width") && $(el).attr("height")) || /aspect-ratio|height\s*:/.test(style);
    if (!sized && !/^data:/.test(src)) missingDimensions.push(src);
  });

  const hreflang: { lang: string; href: string }[] = [];
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const lang = ($(el).attr("hreflang") ?? "").trim();
    const abs = normaliseUrl($(el).attr("href") ?? "", finalUrl);
    if (lang && abs) hreflang.push({ lang: lang.toLowerCase(), href: abs });
  });

  const generator = attr('meta[name="generator" i]', "content");
  const framework =
    generator?.split(/\s|\//)[0] ??
    (html.includes("/_next/") ? "Next.js" : null) ??
    (/<astro-island|astro-slot|data-astro-/.test(html) ? "Astro" : null) ??
    (/data-sveltekit|__sveltekit/.test(html) ? "SvelteKit" : null) ??
    (/__nuxt|_nuxt\//.test(html) ? "Nuxt" : null) ??
    // Asset URLs only: an article that mentions wp-content/ in its text is not a WordPress site.
    (/(?:src|href)\s*=\s*["'][^"']*\/wp-(?:content|includes)\//i.test(html) ? "WordPress" : null) ??
    (/___gatsby|\/page-data\//.test(html) ? "Gatsby" : null) ??
    (/cdn\.shopify\.com/.test(html) ? "Shopify" : null) ??
    (/static\.wixstatic\.com/.test(html) ? "Wix" : null) ??
    (/squarespace\.com/.test(html) ? "Squarespace" : null) ??
    (/webflow\.com|data-wf-page/.test(html) ? "Webflow" : null);

  const platform = detectPlatform(html, generator);
  const seoPlugin = platform === "wordpress" ? detectSeoPlugin(html) : null;

  // Selling signals, read before scripts go: a clickable buy, book or quote action, and a price in the visible text.
  // The control's whole label must be a short action ("Add to basket", "Book now"), so a headline link such as "how to book a payload" is not one.
  const BUY = /^(add to (cart|basket|bag)|buy( it)? now|buy|order( now)?|book( now| online| a \w+| an \w+| your \w+)?|get a quote|request a quote|get a free quote|checkout|reserve( now)?)$/i;
  const buy = $("a, button, input[type=submit], input[type=button]")
    .toArray()
    .some((el) => BUY.test(($(el).text() || $(el).attr("value") || $(el).attr("aria-label") || "").replace(/\s+/g, " ").trim().replace(/[.!→›»]+$/, "").trim()));
  // Local business signals, read before scripts go: a tap-to-call link, and a link or embed to the business's Google listing.
  const tel = $('a[href^="tel:" i]').length > 0;
  const mapsLink = $("a[href], iframe[src]")
    .toArray()
    .some((el) => MAPS_LINK.test($(el).attr("href") ?? $(el).attr("src") ?? ""));
  $("script, style, noscript, template, svg").remove();
  const bodyText = ($("main").length ? $("main") : $("body")).text().replace(/\s+/g, " ").trim();
  // Phone numbers, addresses and opening hours usually sit in the header or footer, outside <main>.
  const pageText = $("body").text().replace(/\s+/g, " ").trim();
  const local = readLocal(pageText, tel, mapsLink, attr('meta[property="og:site_name" i]', "content"));
  const wordCount = bodyText ? bodyText.split(" ").length : 0;
  const price = /(?:[£$€]\s?\d[\d,]*(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s?(?:GBP|USD|EUR)\b)/.test(bodyText);

  return {
    title: text("head > title") ?? text("title"),
    description: attr('meta[name="description" i]', "content"),
    subheadings: $("h2, h3").length,
    h1s: $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get(),
    canonical: attr('link[rel="canonical" i]', "href"),
    canonicalRaw: attr('link[rel="canonical" i]', "href"),
    robotsMeta: attr('meta[name="robots" i]', "content") ?? attr('meta[name="googlebot" i]', "content"),
    googlebotMeta: attr('meta[name="googlebot" i]', "content"),
    lang: attr("html", "lang"),
    viewport: attr('meta[name="viewport" i]', "content"),
    og: {
      title: attr('meta[property="og:title" i]', "content"),
      description: attr('meta[property="og:description" i]', "content"),
      image: attr('meta[property="og:image" i]', "content"),
    },
    jsonLd,
    internalLinks: [...internal],
    externalLinkCount: external,
    imagesTotal,
    imagesMissingAlt: missingAlt,
    imagesMissingDimensions: missingDimensions,
    hreflang,
    wordCount,
    commerce: { price, buy },
    local,
    generator,
    framework,
    platform,
    seoPlugin,
  };
}
