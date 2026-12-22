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

## Live check after deploy

<The proof above is against the local build. Caches, CDNs and build steps can still drop a change, so a fix is shipped only when the deployed site shows it. One row per fixed check, so the next person can confirm it in seconds without a full crawl. Use a real URL from the diff, and a command that reads the public URL, never localhost.>

| URL tested | Before (crawler saw) | Change | After (should see) | One check on the live site |
|---|---|---|---|---|
| `https://<site>/pricing/` | no `<link rel="canonical">` | `metadata.alternates.canonical` in `app/pricing/page.tsx` | `<link rel="canonical" href="https://<site>/pricing/">` | `curl -s https://<site>/pricing/ \| grep -o '<link rel="canonical"[^>]*>'` |
| `https://<site>/robots.txt` | no `Sitemap:` line | `public/robots.txt` | `Sitemap: https://<site>/sitemap.xml` | `curl -s https://<site>/robots.txt \| grep -i '^sitemap:'` |

Live-check log: one row per run against the deployed site, added at the bottom. Never edit or delete an earlier row: a later failing run must not erase the pass that proved the fix shipped. `shipseo diff ... --log shipseo/live-checks.md` appends the row for you (run id, time, build from the site's build header, meta tag or Next.js build id, else a fingerprint of its own scripts and stylesheets) and copies it here. The fix is shipped from the first passing row; a failing row on the baseline's build means not deployed yet, and a pass followed by a fail on a later build means it was reverted.

| Run | Checked at (UTC) | Live build | Result | Still open |
|---|---|---|---|---|
| `<run id>` | `<time>` | `<build>` | `<n fixed, n still open, n new>` | `<ids or none>` |

Then the whole set, against the deployed site:

```
npx -y shipseo recheck https://<site> --from shipseo/before.json --out shipseo-live
npx -y shipseo diff shipseo/before.json shipseo-live/after.json --attempted shipseo/attempted.json --log shipseo/live-checks.md
```

Anything still open there but fixed locally is a deploy problem (cache, CDN rule, a build step), not a ShipSEO fix that failed: say which. The diff's runs table says which kind: **Same build as the baseline** means the deploy has not happened yet; **New build since the baseline** means it deployed and the change did not take or was undone. For each check still open, the diff also says whether the element the fix touches (title, description, canonical, JSON-LD and so on) changed on that page: unchanged means the fix never reached it; changed means it arrived and is not enough.

Rules: no screenshots of terminals, no scores, no "improved SEO by X%". The diff table is the claim and the evidence.
