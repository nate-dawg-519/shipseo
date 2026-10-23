---
name: shipseo-verify
description: "Prove ShipSEO fixes worked: build the site, serve it locally, re-crawl the same URLs, diff against the baseline, and produce the before/after table for the pull request. Use after applying SEO fixes, or when the user asks to verify, re-check or confirm SEO changes before merging. Step 3 of the shipseo loop."
license: MIT
metadata:
  author: nate-dawg-519
  version: "0.1.0"
---

# ShipSEO verify

A fix that has not been re-crawled is not a fix.

## Build and serve

Use the project's own commands. Common patterns:

| Framework | Build | Serve |
|---|---|---|
| Next.js | `npm run build` | `npm run start -- -p 3100` |
| Astro | `npm run build` | `npx -y serve dist -l 3100` or `npm run preview -- --port 3100` |
| SvelteKit (adapter-static) | `npm run build` | `npx -y serve build -l 3100` |
| Hugo | `hugo --baseURL http://localhost:3100/` | `npx -y serve public -l 3100` |
| Jekyll | `bundle exec jekyll build` | `npx -y serve _site -l 3100` |
| Eleventy | `npx @11ty/eleventy` | `npx -y serve _site -l 3100` |
| Plain HTML / custom | the repo's build script, if any | `npx -y serve <output dir> -l 3100` |

Start the server in the background, wait until `curl -sI http://localhost:3100/` returns 200, and keep the PID to stop it afterwards. If the site needs environment variables to build, use the repo's `.env.example` and say so in the PR. If the build takes over ten minutes or needs secrets you do not have, stop and report.

Static exports often serve `/about/` as `/about/index.html` and `/about` as 404 or 301. Use a server that handles clean URLs (`serve` does) so trailing-slash differences do not show up as false regressions.

## Re-crawl

```bash
npx -y shipseo recheck <live-url> --base http://localhost:3100 --out shipseo
```

This fetches the same URLs as `before.json` from the local server, maps them back to the live origin so the keys match, and writes `shipseo/after.json` and `shipseo/report-after.md`. Expect `http.*` and `links.*` findings for URLs that are served by the production edge rather than the build (redirect rules on Cloudflare, say). Those show as "still open" and go in the PR as "verify in production".

## Diff

```bash
npx -y shipseo diff shipseo/before.json shipseo/after.json --attempted shipseo/attempted.json
```

Output is Markdown with four sections: fixed in this change, fixed but not by this change, still open, new since the baseline.

Act on it:

- **Still open and attempted**: the fix did not take. Look at `after.json` for that URL. Usually the edit was in a file the route does not use, or the build cached the old output. Fix it or revert that edit and move the key from `attempted.json` to the deferred list with "still failing after fix".
- **New**: a regression. Almost always caused by your change (a duplicated description after copying it to a template, a canonical pointing at localhost because you used the base URL). Fix before opening the PR. Never ship a PR with new findings you introduced.
- **Fixed, but not by this change**: do not claim them. They stay in that section.

Run `recheck` and `diff` again after any correction. The PR body is the final diff.

## Clean up

Stop the local server. Remove any build output that is not git-ignored. Make sure `shipseo/before.json`, `after.json`, `report.md`, `attempted.json` and `changes.md` are committed with the fixes so the next run has a baseline to diff against.
