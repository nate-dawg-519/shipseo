# Changelog

## 0.1.1

- Crawler: one retry on 429 and 502 to 504 honouring Retry-After, one retry on connection errors, 5 MB body cap, `--delay` for rate-limited sites

## 0.1.0

First release. One site, one PR.

- Crawler: sitemap and link discovery, redirect chains, link status checks, `--base` re-check against a local build with URLs mapped back to the live origin
- 32 checks across HTTP, titles, descriptions, headings, canonicals, indexing, links, structured data, HTML and AI crawler access, each with a recipe, a safety flag and a verification step
- `diff` with fixed, fixed elsewhere, still open and new, for the PR body
- Skills: `shipseo` (the loop), `shipseo-audit`, `shipseo-fix`, `shipseo-verify`, with framework adapters for Next.js, Astro, SvelteKit, Hugo, Jekyll, Eleventy, plain HTML and custom generators
- Agent: `shipseo-fixer` for parallel fix batches
- Claude Code plugin manifest and marketplace, `npx skills add` layout
