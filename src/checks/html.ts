import type { Check } from "../types.js";
import { finding, htmlPages } from "./helpers.js";

export const htmlChecks: Check[] = [
  {
    id: "og.missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => !p.og.title || !p.og.description || !p.og.image)
        .map((p) => {
          const missing = (["title", "description", "image"] as const).filter((k) => !p.og[k]);
          return finding(
            "og.missing",
            "low",
            p.url,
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
    id: "html.lang-missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => !p.lang)
        .map((p) =>
          finding(
            "html.lang-missing",
            "low",
            p.url,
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
          finding(
            "html.viewport-missing",
            "medium",
            p.url,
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
      return htmlPages(ctx)
        .filter((p) => p.wordCount < 200)
        .map((p) =>
          finding(
            "html.thin-server-html",
            "medium",
            p.url,
            `Only ${p.wordCount} words in server HTML${p.htmlBytes > 50000 ? ", but the page is large: likely client-rendered" : ""}`,
            {
              kind: "content",
              recipe:
                p.htmlBytes > 50000
                  ? "Render the main content on the server (SSR or static export) so crawlers and AI agents see it without executing JavaScript."
                  : "Either add substantive content or noindex the page if it is a utility page.",
              safe: false,
            },
            "Re-crawl: at least 200 words in server HTML, or page is noindexed",
            { wordCount: p.wordCount, htmlBytes: p.htmlBytes },
          ),
        );
    },
  },
  {
    id: "images.alt-missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.imagesMissingAlt.length > 0)
        .map((p) =>
          finding(
            "images.alt-missing",
            "low",
            p.url,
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
];
