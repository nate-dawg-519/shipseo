# Pull request template

Title: `seo: <n> fixes across <n> pages (shipseo)`

Body:

```markdown
## What this does

<One paragraph. Which checks were fixed, how many pages, and the one-line approach: "added metadata to the base layout so every page gets a canonical" beats "edited 40 files".>

## Proof

<Paste the output of `shipseo diff` here, unedited. Fixed / fixed elsewhere / still open / new.>

## Files

| File | Why |
|---|---|
| `src/layouts/Base.astro` | canonical, og tags for every page |
| `public/robots.txt` | Sitemap: line |
| `shipseo/*` | baseline and after-crawl for the next run |

## Needs a decision

<Findings not applied because they change policy or could lower rankings. One line each: check, pages, the recipe, what you recommend.>

- `ai.bots-blocked`: robots.txt blocks GPTBot and PerplexityBot. If being cited in AI answers matters, remove those two Disallow blocks. Recommend removing.

## Deferred

<Findings in scope that were not shipped, with the reason.>

- `title.length` on `/solar-flares-aurora-july-2026/`: headline, left as written.
- `http.redirect-chain` on 3 URLs: redirects configured on the CDN, not in this repo. Verify in production.

## How to verify after deploy

```
npx -y shipseo recheck https://<site> --from shipseo/before.json
npx -y shipseo diff shipseo/before.json shipseo/after.json
```
```

Rules: no screenshots of terminals, no scores, no "improved SEO by X%". The diff table is the claim and the evidence.
