# Releasing

## Checklist

1. `npm test` green, `npm run build` clean.
2. Version in five places: `package.json`, `src/version.ts`, `.claude-plugin/plugin.json`, the four `skills/*/SKILL.md`, the footer of `site/index.html`. `grep -rn "0\.3\.0" --include=*.json --include=*.ts --include=*.md --include=*.html . | grep -v node_modules` should list only those and the changelog.
3. `CHANGELOG.md` heading for the version has no "(unreleased)".
4. Commit, tag, push the tag: `git tag vX.Y.Z && git push origin main --tags`.
5. `npm publish --access public` (first publish) or `npm publish`. The package ships `dist/`, `skills/` and `agents/`; `prepublishOnly` runs the build and the tests.
6. GitHub release from the tag with the notes below. The Action runs `shipseo@latest` from npm by default, so Watch users get the release as soon as npm has it; `action.yml` itself is fetched from the tag they reference.
7. Move the `v1` tag (from 1.0.0 onwards) so `uses: nate-dawg-519/shipseo@v1` tracks the latest 1.x: `git tag -f v1 && git push -f origin v1`.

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
