#!/usr/bin/env node
// Bundles the MCP server and everything it needs into one file. Usage:
//   node scripts/build-mcp.mjs          dist/mcp.js, started by "shipseo mcp"
//   node scripts/build-mcp.mjs --mcpb   also build/mcpb/, the folder that becomes the double-click file for Claude's
//                                       desktop app. A .mcpb is a zip with manifest.json at the top; .github/workflows/publish.yml packs it
import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = join(root, "dist", "mcp.js");

const { metafile } = await build({
  entryPoints: [join(root, "mcp", "main.ts")],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  minifySyntax: true,
  minifyWhitespace: true,
  legalComments: "eof",
  metafile: true,
  logLevel: "warning",
  // Some bundled packages are CommonJS and call require().
  banner: { js: 'import{createRequire as __cr}from"node:module";const require=__cr(import.meta.url);' },
});

// The bundle carries other people's code, so their licences go wherever it goes, npm package included.
writeFileSync(join(root, "dist", "mcp-THIRD-PARTY-NOTICES.txt"), notices(metafile));

if (process.argv.includes("--mcpb")) {
  const dir = join(root, "build", "mcpb");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, "server"), { recursive: true });
  copyFileSync(outfile, join(dir, "server", "index.mjs"));
  for (const f of ["LICENSE", "NOTICE"]) copyFileSync(join(root, f), join(dir, f));
  copyFileSync(join(root, "mcp", "icon.png"), join(dir, "icon.png"));
  const manifest = JSON.parse(readFileSync(join(root, "mcp", "manifest.json"), "utf8"));
  manifest.version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  copyFileSync(join(root, "dist", "mcp-THIRD-PARTY-NOTICES.txt"), join(dir, "THIRD-PARTY-NOTICES.txt"));
}

/** The licence of every package whose code is in the bundle. */
function notices(meta) {
  const dirs = new Set();
  for (const input of Object.keys(meta.inputs)) {
    const m = input.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (m) dirs.add(m[1]);
  }
  return [...dirs]
    .sort()
    .map((d) => {
      const pkg = JSON.parse(readFileSync(join(root, d, "package.json"), "utf8"));
      const name = ["LICENSE", "LICENSE.md", "LICENSE.txt", "license", "LICENCE", "License"].find((f) => {
        try {
          return readFileSync(join(root, d, f));
        } catch {
          return false;
        }
      });
      const body = name ? readFileSync(join(root, d, name), "utf8").trim() : `Licence: ${pkg.license ?? "not stated"}`;
      return `${pkg.name} ${pkg.version} (${pkg.license ?? "see below"})\n\n${body}\n`;
    })
    .join("\n" + "-".repeat(72) + "\n\n");
}
