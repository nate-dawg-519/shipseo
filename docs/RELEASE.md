# Releasing

## Checklist

1. `npm test` green, `npm run build` clean.
2. Version in every place it appears: `package.json` (and `package-lock.json` via `npm install --package-lock-only`), `src/version.ts`, `.claude-plugin/plugin.json`, the four `skills/*/SKILL.md`, the footer of `site/index.html`, the header and footer of `site/guide/index.html`, and `softwareVersion` in the home page JSON-LD. `grep -rn "0\.3\.1" --include=*.json --include=*.ts --include=*.md --include=*.html . | grep -v node_modules` should list only those and the changelog.
3. `CHANGELOG.md` has a `## X.Y.Z` heading for the version. The release notes on GitHub are taken from that section.
4. Merge to `main`, then tag and push the tag: `git tag vX.Y.Z origin/main && git push origin vX.Y.Z`. Or, on GitHub, Releases, Draft a new release, type the new tag `vX.Y.Z` with target `main`, and publish it: that creates the tag, and the workflow fills in the notes from the changelog.
5. The Publish workflow (`.github/workflows/publish.yml`) does the rest: it checks the tag, `package.json`, `src/version.ts` and the changelog agree and that the tag is on `main`, runs lint, tests, build and `npm pack --dry-run`, publishes with `npm publish --access public`, then creates the GitHub release. The Action runs `shipseo@latest` from npm by default, so Watch users get the release as soon as npm has it; `action.yml` itself is fetched from the tag they reference.
6. Move the `v1` tag (from 1.0.0 onwards) so `uses: nate-dawg-519/shipseo@v1` tracks the latest 1.x: `git tag -f v1 && git push -f origin v1`.

To rehearse without publishing, run the Publish workflow by hand from the Actions tab with "dry-run" ticked (the default).

## npm authentication

The workflow works with either of these. Trusted publishing is preferred: no long-lived secret to leak or rotate.

- **First publish (once):** npm will only let you set up a trusted publisher for a package that already exists. Either publish 0.3.1 from your own machine (`npm login`, then `npm publish --access public` on a clean checkout of the tag), or create a granular access token on npmjs.com with publish rights and two-factor bypass, save it as the `NPM_TOKEN` repository secret, and push the tag.
- **Trusted publishing (from then on):** on npmjs.com, package `shipseo`, Settings, Trusted Publisher, GitHub Actions: owner `nate-dawg-519`, repository `shipseo`, workflow `publish.yml`, no environment. Then delete the `NPM_TOKEN` secret and, under Publishing access, require two-factor and disallow tokens. Provenance statements are added automatically once the repository is public.

## Release notes: 0.3.0

ShipSEO 0.3.0 is the last release before 1.0. It adds the three modes around the original fix loop, enforces the privacy promise in code, and freezes the formats.

**Four modes.** `shipseo` with no arguments asks what you want.

- Check: `shipseo check <url>` writes a report that leads with what to ship today. Changes nothing.
- Fix: `/shipseo <url>` in Claude Code, Cursor or Codex. Crawl, fix in the repo, rebuild, re-crawl, one pull request with the before/after table as its body.
- Watch: a GitHub Action. Checks a URL on every pull request, comments the diff, fails the job on new findings at or above a severity you choose.
- Deep: `shipseo connect` lists providers you can plug in with your own keys, cheapest first: Google PageSpeed for Core Web Vitals, DataForSEO for rankings and AI Overview citations, haimaker for whether ChatGPT, Claude and Gemini cite you. Runs under a per-run budget (default $1.00), with `--estimate` to price a run first and a 7-day cache so re-runs do not pay twice.

**Privacy, enforced.** Every request goes through a host allowlist: the site you point it at, your local build, and any provider you connected. Anything else is refused before it is sent, and the report lists the hosts contacted. Credentials are scrubbed from every report, log and error. No telemetry, no account. `SECURITY.md` has the detail.

**New checks.** `images.dimensions-missing` and four hreflang checks (invalid codes such as `en-UK`, missing self-reference, non-reciprocal pairs, dead alternates). `--profile news` allows headline-length titles. 44 checks, each with a fixture that makes it fire and one that keeps it silent, 111 tests.

**Frozen.** `docs/CONTRACT.md` lists what will not change without a major version: check ids, the finding shape, `before.json`, the finding key, CLI commands and exit codes, the Action's inputs and the `SHIPSEO_*` variables. A test fails the build if any of it drifts.

**Stress tested.** 20 public sites across Next.js, Astro, SvelteKit, Hugo, Jekyll, Eleventy, Docusaurus, VitePress, WordPress, Ghost, Shopify, Squarespace, Webflow and custom stacks, about 3,000 pages and 12,000 link checks, no crashes. Three noisy checks were quietened as a result (see 0.2.1 in the changelog).

Install: `npx shipseo check https://example.com`, or `/plugin marketplace add nate-dawg-519/shipseo` then `/plugin install shipseo@shipseo`.

## Release notes: 1.0.0 (template)

Same as 0.3.0 plus: link to the first merged or open proof pull request on a site people recognise, the sentence "The contract is now frozen: nothing in `docs/CONTRACT.md` changes before 2.0", and whatever the first week of outside use changed.
