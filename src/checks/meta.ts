import type { Check } from "../types.js";
import { groupBy, htmlPages, indexablePages, pageFinding } from "./helpers.js";

const GENERIC_TITLES = /^(home|homepage|index|untitled|welcome|new page|document|page title|title)$/i;

export const metaChecks: Check[] = [
  {
    id: "title.missing",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => !p.title)
        .map((p) =>
          pageFinding(
            p,
            "title.missing",
            "high",
            "No <title> element in server HTML",
            {
              kind: "metadata",
              recipe: "Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1.",
              safe: true,
            },
            "Re-crawl: <title> present, 10 to 70 characters, unique across indexable pages",
            { h1: p.h1s[0] ?? null },
          ),
        );
    },
  },
  {
    id: "title.duplicate",
    run(ctx) {
      const groups = groupBy(indexablePages(ctx), (p) => (p.title ? p.title.trim().toLowerCase() : null));
      const out = [];
      for (const [, pages] of groups) {
        if (pages.length < 2) continue;
        const urls = pages.map((p) => p.url);
        for (const p of pages) {
          out.push(
            pageFinding(
              p,
              "title.duplicate",
              "high",
              `Title "${p.title}" is shared by ${pages.length} indexable pages`,
              {
                kind: "metadata",
                recipe: "Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead.",
                safe: false,
              },
              "Re-crawl: no other indexable page carries the same title",
              { sharedWith: urls.filter((u) => u !== p.url).slice(0, 10), title: p.title },
            ),
          );
        }
      }
      return out;
    },
  },
  {
    id: "title.length",
    run(ctx) {
      // News sites write headlines, not titles; Google shows them in full in Top Stories. The news profile allows 110.
      const max = ctx.profile === "news" ? 110 : 70;
      return indexablePages(ctx)
        .filter((p) => p.title && (p.title.length < 10 || p.title.length > max))
        .map((p) =>
          pageFinding(
            p,
            "title.length",
            "low",
            `Title is ${p.title!.length} characters: "${p.title}"`,
            {
              kind: "metadata",
              recipe:
                p.title!.length > max
                  ? `Trim to ${max === 110 ? 100 : 60} characters or fewer, keeping the primary query at the front.${max === 70 ? " News headlines may be left as written, or run with --profile news." : ""}`
                  : "Expand to at least 40 characters: add the benefit or the brand.",
              safe: false,
            },
            `Re-crawl: title is 10 to ${max} characters`,
            { length: p.title!.length, threshold: p.title!.length > max ? max : 10 },
          ),
        );
    },
  },
  {
    id: "title.generic",
    run(ctx) {
      const host = new URL(ctx.origin).hostname.replace(/^www\./, "");
      return indexablePages(ctx)
        .filter((p) => p.title && (GENERIC_TITLES.test(p.title.trim()) || p.title.trim().toLowerCase() === host))
        .map((p) =>
          pageFinding(
            p,
            "title.generic",
            "medium",
            `Title is generic: "${p.title}"`,
            { kind: "metadata", recipe: "Replace with primary query + benefit + brand, 40 to 60 characters.", safe: false },
            "Re-crawl: title is not a generic label or the bare domain",
          ),
        );
    },
  },
  {
    id: "meta.description.missing",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => !p.description)
        .map((p) =>
          pageFinding(
            p,
            "meta.description.missing",
            "medium",
            "No meta description",
            {
              kind: "metadata",
              recipe: "Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.",
              safe: true,
            },
            "Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages",
          ),
        );
    },
  },
  {
    id: "meta.description.duplicate",
    run(ctx) {
      const groups = groupBy(indexablePages(ctx), (p) => (p.description ? p.description.trim().toLowerCase() : null));
      const out = [];
      for (const [, pages] of groups) {
        if (pages.length < 2) continue;
        for (const p of pages) {
          out.push(
            pageFinding(
              p,
              "meta.description.duplicate",
              "medium",
              `Meta description is shared by ${pages.length} indexable pages`,
              { kind: "metadata", recipe: "Write a description specific to this page's content.", safe: false },
              "Re-crawl: no other indexable page carries the same description",
              { sharedWith: pages.map((x) => x.url).filter((u) => u !== p.url).slice(0, 10) },
            ),
          );
        }
      }
      return out;
    },
  },
  {
    id: "meta.description.length",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => p.description && (p.description.length < 50 || p.description.length > 160))
        .map((p) =>
          pageFinding(
            p,
            "meta.description.length",
            "low",
            `Meta description is ${p.description!.length} characters`,
            {
              kind: "metadata",
              recipe: p.description!.length > 160 ? "Trim to 155 characters, front-loading the value." : "Expand to 120 to 155 characters with a concrete benefit.",
              safe: false,
            },
            "Re-crawl: description is 50 to 160 characters",
            { length: p.description!.length, threshold: p.description!.length > 160 ? 160 : 50 },
          ),
        );
    },
  },
  {
    id: "h1.missing",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.h1s.length === 0)
        .map((p) =>
          pageFinding(
            p,
            "h1.missing",
            "medium",
            "No <h1> in server HTML",
            { kind: "html", recipe: "Add one <h1> that states the page topic. Usually the visible page heading should become the h1.", safe: true },
            "Re-crawl: exactly one <h1>",
            { title: p.title },
          ),
        );
    },
  },
  {
    id: "h1.multiple",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.h1s.length > 1)
        .map((p) =>
          pageFinding(
            p,
            "h1.multiple",
            "low",
            `${p.h1s.length} <h1> elements: ${p.h1s.slice(0, 3).map((h) => `"${h}"`).join(", ")}`,
            { kind: "html", recipe: "Keep one <h1> for the page topic, demote the rest to <h2>.", safe: false },
            "Re-crawl: exactly one <h1>",
            { h1s: p.h1s },
          ),
        );
    },
  },
];
