#!/usr/bin/env node
/**
 * Refreshes everything this site takes from the Koda repository:
 *
 *   node scripts/sync-koda.mjs [path-to-koda]      (default: ../koda)
 *
 * 1. builds Koda's browser build (`pnpm build:web`) and copies it to public/live
 * 2. records the commit in src/koda/source.json, shown in the docs status bar
 * 3. writes src/koda/sample-changes.json (the diffs of the review desk) from Koda's fixtures and
 *    src/koda/brands.ts (logos) from its artwork
 *
 * Run `node scripts/capture-screens.mjs` afterwards to retake the screenshots.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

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

// Koda's fixtures and artwork are TypeScript behind an alias: bundle them with Koda's own Vite.
const renderer = resolve(koda, "src/renderer/src");
const { build } = await import(pathToFileURL(createRequire(join(koda, "package.json")).resolve("vite")).href);
const out = mkdtempSync(join(tmpdir(), "koda-sync-"));
await build({
  configFile: false,
  logLevel: "error",
  root: koda,
  resolve: { alias: { "@koda/contracts": resolve(koda, "src/contracts"), "@": renderer } },
  build: {
    ssr: true,
    outDir: out,
    rollupOptions: {
      input: { code: join(renderer, "mocks/code.ts"), art: join(renderer, "design-system/brands/art/originals.ts") },
      output: { entryFileNames: "[name].mjs" },
    },
  },
});

const worktree = Object.values(await import(pathToFileURL(join(out, "code.mjs")).href))
  .map((value) => value?.["wt-checkout"])
  .find((value) => value?.diffs);
const [note] = worktree.notes;
const changes = {
  branch: worktree.branch,
  base: worktree.baseBranch,
  note: { who: note.author.agentId, path: note.path, line: note.line, body: note.body },
  files: worktree.diffs.map((diff, i) => ({
    path: diff.path,
    language: diff.language,
    status: worktree.changes[i].status,
    staged: worktree.changes[i].staged,
    added: diff.added,
    removed: diff.removed,
    hunks: diff.hunks.map((hunk) => ({
      header: hunk.header,
      lines: hunk.lines.map((line) => ({ kind: line.kind, text: line.content, old: line.oldNumber ?? null, new: line.newNumber ?? null })),
    })),
  })),
};
writeFileSync(resolve(root, "src/koda/sample-changes.json"), `${JSON.stringify(changes, null, 1)}\n`);

const lobe = (file) => {
  const svg = readFileSync(join(koda, "node_modules/@lobehub/icons-static-svg/icons", `${file}.svg`), "utf8");
  const body = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/<title>.*?<\/title>/, "");
  return { viewBox: /viewBox="([^"]+)"/.exec(svg)[1], body };
};
/** Marks the app draws in one colour. */
const simple = (file) => {
  const svg = readFileSync(join(koda, "node_modules/simple-icons/icons", `${file}.svg`), "utf8");
  return { viewBox: "0 0 24 24", body: `<path fill="currentColor" d="${/ d="([^"]+)"/.exec(svg)[1]}"/>` };
};
const { originals } = await import(pathToFileURL(join(out, "art.mjs")).href);
const ai = { claude: "claude-color", openai: "openai", gemini: "gemini-color", grok: "grok", mistral: "mistral-color", deepseek: "deepseek-color", qwen: "qwen-color", anthropic: "anthropic", xai: "xai", ollama: "ollama" };
const brands = {
  ...Object.fromEntries(Object.entries(ai).map(([name, file]) => [name, lobe(file)])),
  ...Object.fromEntries(["slack", "gmail", "figma", "google-drive"].map((name) => [name, originals[name]])),
  notion: simple("notion"),
};
const brandsFile = resolve(root, "src/koda/brands.ts");
const banner = readFileSync(brandsFile, "utf8").split("export const brands")[0];
writeFileSync(brandsFile, `${banner}export const brands = ${JSON.stringify(brands, null, 2)} satisfies Record<string, BrandArt>;\n\nexport type Brand = keyof typeof brands;\n`);
rmSync(out, { recursive: true, force: true });

const source = {
  commit: git("rev-parse", "HEAD"),
  date: git("log", "-1", "--format=%cs"),
  version: JSON.parse(readFileSync(resolve(koda, "package.json"), "utf8")).version,
};
writeFileSync(resolve(root, "src/koda/source.json"), `${JSON.stringify(source, null, 2)}\n`);
console.log(`public/live is Koda ${source.version} at ${source.commit.slice(0, 8)} (${source.date})`);
