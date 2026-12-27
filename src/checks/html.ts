import type { Check } from "../types.js";
import { htmlPages, indexablePages, pageFinding, trimUrl } from "./helpers.js";

export const THIN_WORDS = 100;
/** Below this many words in a page this heavy, the content is almost certainly rendered in the browser. */
const CSR_WORDS = 50;
const CSR_BYTES = 100_000;

export const htmlChecks: Check[] = [
  {
    id: "og.missing",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => !p.og.title || !p.og.description || !p.og.image)
        .map((p) => {
          const missing = (["title", "description", "image"] as const).filter((k) => !p.og[k]);
          return pageFinding(
            p,
            "og.missing",
            "low",
            `Missing og:${missing.join(", og:")}`,
            {
              kind: "metadata",
              recipe: "Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).",
              safe: true,
            },
            "Re-crawl: og:title, og:description and og:image all present",
            { missing },
          );
        });
    },
  },
  {
    id: "og.image-unreachable",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => {
          if (!p.og.image) return false;
          const s = ctx.linkStatus[p.og.image] ?? ctx.linkStatus[trimUrl(p.og.image)];
          return s !== undefined && s !== 200;
        })
        .map((p) =>
          pageFinding(
            p,
            "og.image-unreachable",
            "medium",
            `og:image ${p.og.image} returns ${ctx.linkStatus[p.og.image!] ?? ctx.linkStatus[trimUrl(p.og.image!)]}`,
            { kind: "metadata", recipe: "Point og:image at an image that exists (absolute URL, 1200x630). Shares on social and in chat previews are blank until this is fixed.", safe: true },
            "Re-crawl: og:image URL returns 200",
            { image: p.og.image },
          ),
        );
    },
  },
  {
    id: "html.lang-missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => !p.lang)
        .map((p) =>
          pageFinding(
            p,
            "html.lang-missing",
            "low",
            "<html> has no lang attribute",
            { kind: "html", recipe: 'Add lang to the <html> element, e.g. <html lang="en-GB">.', safe: true },
            "Re-crawl: <html lang> present",
          ),
        );
    },
  },
  {
    id: "html.viewport-missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => !p.viewport)
        .map((p) =>
          pageFinding(
            p,
            "html.viewport-missing",
            "medium",
            "No viewport meta tag, page will fail mobile-friendly checks",
            { kind: "html", recipe: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.', safe: true },
            "Re-crawl: viewport meta present",
          ),
        );
    },
  },
  {
    id: "html.thin-server-html",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => p.wordCount < THIN_WORDS)
        .map((p) => {
          const csr = p.wordCount < CSR_WORDS && p.htmlBytes > CSR_BYTES;
          return pageFinding(
            p,
            "html.thin-server-html",
            csr ? "medium" : "low",
            csr
              ? `Only ${p.wordCount} words in ${Math.round(p.htmlBytes / 1024)} KB of server HTML: the content is probably rendered in the browser`
              : `Only ${p.wordCount} words of text in server HTML`,
            {
              kind: "content",
              recipe: csr
                ? "Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript."
                : "Leave it if the page does its job as it is (contact, menu, list of links, privacy). If people should find it in search, add useful text. If the text is on the page but added by scripts, put it in the server HTML. Being short is not a reason to noindex a page.",
              safe: false,
            },
            `Re-crawl: at least ${THIN_WORDS} words in server HTML`,
            { wordCount: p.wordCount, htmlBytes: p.htmlBytes, threshold: THIN_WORDS, clientRendered: csr },
          );
        });
    },
  },
  {
    id: "images.alt-missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.imagesMissingAlt.length > 0)
        .map((p) =>
          pageFinding(
            p,
            "images.alt-missing",
            "low",
            `${p.imagesMissingAlt.length} of ${p.imagesTotal} images have no alt attribute, e.g. ${p.imagesMissingAlt[0]}`,
            {
              kind: "html",
              recipe: 'Add alt text describing the image content. Use alt="" only for purely decorative images.',
              safe: true,
            },
            "Re-crawl: every <img> has an alt attribute",
            { missing: p.imagesMissingAlt.slice(0, 20), total: p.imagesTotal },
          ),
        );
    },
  },

  {
    id: "images.dimensions-missing",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => p.imagesMissingDimensions.length > 0)
        .map((p) =>
          pageFinding(
            p,
            "images.dimensions-missing",
            "low",
            `${p.imagesMissingDimensions.length} of ${p.imagesTotal} images have no width and height, e.g. ${p.imagesMissingDimensions[0]}`,
            {
              kind: "html",
              recipe: "Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).",
              safe: true,
            },
            "Re-crawl: every <img> has width and height or an aspect-ratio",
            { missing: p.imagesMissingDimensions.slice(0, 20), total: p.imagesTotal },
          ),
        );
    },
  },
];
