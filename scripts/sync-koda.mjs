#!/usr/bin/env node
/**
 * Refreshes everything this site takes from the Koda repository:
 *
 *   node scripts/sync-koda.mjs [path-to-koda]      (default: ../koda)
 *
 * 1. builds Koda's browser build (`pnpm build:web`) and copies it to public/live
 * 2. records the commit in src/koda/source.json, shown in the docs status bar
 *
 * Run `node scripts/capture-screens.mjs` afterwards to retake the screenshots.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const koda = resolve(process.argv[2] ?? resolve(root, "../koda"));

if (!existsSync(resolve(koda, "vite.web.config.ts"))) {
  console.error(`No Koda checkout at ${koda}. Pass its path: node scripts/sync-koda.mjs <path>`);
  process.exit(1);
}

const git = (...args) => execFileSync("git", ["-C", koda, ...args], { encoding: "utf8" }).trim();

execFileSync("pnpm", ["build:web"], { cwd: koda, stdio: "inherit" });

const live = resolve(root, "public/live");
rmSync(live, { recursive: true, force: true });
cpSync(resolve(koda, "dist-web"), live, { recursive: true });

// The demo is embedded in this site: keep it out of search results.
const index = resolve(live, "index.html");
writeFileSync(
  index,
  readFileSync(index, "utf8").replace("<head>", '<head>\n    <meta name="robots" content="noindex" />'),
);

const source = {
  commit: git("rev-parse", "HEAD"),
  date: git("log", "-1", "--format=%cs"),
  version: JSON.parse(readFileSync(resolve(koda, "package.json"), "utf8")).version,
};
writeFileSync(resolve(root, "src/koda/source.json"), `${JSON.stringify(source, null, 2)}\n`);
console.log(`public/live is Koda ${source.version} at ${source.commit.slice(0, 8)} (${source.date})`);
