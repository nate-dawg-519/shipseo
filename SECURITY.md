# Security and privacy

## What ShipSEO does with your data

Nothing leaves your machine except requests to the site you are checking.

- **No telemetry, no analytics, no account.** ShipSEO never contacts its authors or any third party on its own behalf.
- **One network boundary.** Every outbound request passes through a host allowlist (`src/network.ts`). The allowlist holds the target site, your local build if you pass `--base`, and any provider you connect by setting its key. Anything else is refused before the request is made, and the count of refused requests appears in the report under "Hosts contacted".
- **Keys stay local.** Provider keys are read from environment variables, sent only to that provider over HTTPS, and scrubbed from every report, JSON file, log line and error message before it is written or printed.
- **Reports are files on your disk.** `shipseo/before.json`, `after.json` and `report.md` are written to the output directory you choose and nowhere else.
- **One runtime dependency** (cheerio), no headless browser, no Python, no background process.

What is outside ShipSEO's control: when you run it through an AI coding agent (Claude Code, Cursor, Codex), the agent reads the crawl results and sends them to its model provider as part of the session, like any other file it reads. The CLI on its own sends nothing anywhere.

## Reporting a vulnerability

Please do not open a public issue for security problems.

Use GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). Include a minimal reproduction, the version (`shipseo --help` prints it) and the impact you believe it has.

You will get an acknowledgement within 7 days. Fixes for confirmed issues ship as a patch release, and the reporter is credited in the changelog unless they prefer not to be.

## Supported versions

Only the latest minor release receives fixes. Upgrade with `npm install -g shipseo@latest` or `npx shipseo@latest`.

## Scope notes

- ShipSEO crawls whatever URL you give it. Do not point it at sites you are not allowed to crawl.
- The host allowlist is a privacy and SSRF guard for ShipSEO's own requests. It does not sandbox the agent that runs the skills; that is the agent's job.
- The `fix` mode edits files in a repository you have checked out. It never pushes or merges on its own; the agent opens a pull request for you to review.
