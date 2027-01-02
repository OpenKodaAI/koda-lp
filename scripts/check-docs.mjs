#!/usr/bin/env node
/**
 * Says what is broken in content/docs: pages missing from the navigation or from disk, links to pages
 * or headings that do not exist, pictures that were never taken, and sources that Koda does not have.
 *
 *   node scripts/check-docs.mjs [path-to-koda] [--only=work/chat,team/skills]
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import matter from "gray-matter";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const koda = args.find((arg) => !arg.startsWith("--"));
const only = args.find((arg) => arg.startsWith("--only="))?.slice(7).split(",");

const docs = join(root, "content/docs");
const onDisk = readdirSync(docs, { recursive: true }).filter((f) => f.endsWith(".mdx")).map((f) => f.slice(0, -4).replaceAll("\\", "/"));
const inNav = [...readFileSync(join(root, "src/lib/docs/nav.ts"), "utf8").matchAll(/slug: "([^"]+)", title: "([^"]+)"/g)];

// The same rule as src/lib/docs/slug.ts.
const slugify = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const problems = [];
const say = (slug, text) => (!only || only.includes(slug)) && problems.push(`${slug}: ${text}`);

const pages = new Map();
for (const slug of onDisk) {
  const { data, content } = matter(readFileSync(join(docs, `${slug}.mdx`), "utf8"));
  const seen = new Map();
  const ids = new Set();
  const text = content.replace(/^```[\s\S]*?^```/gm, "");
  for (const [, heading] of text.matchAll(/^#{2,3} (.+)$/gm)) {
    const base = slugify(heading.replace(/[`*]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    ids.add(count ? `${base}-${count + 1}` : base);
  }
  pages.set(slug, { data, text, ids });
}

for (const [, slug, title] of inNav) {
  const page = pages.get(slug);
  if (!page) say(slug, "in the navigation, not on disk");
  else if (page.data.title !== title) say(slug, `title "${page.data.title}", navigation says "${title}"`);
}
const known = new Set(inNav.map(([, slug]) => slug));
for (const [slug, { data, text, ids }] of pages) {
  if (!known.has(slug)) say(slug, "not in the navigation");
  if (!data.title || !data.summary) say(slug, "needs a title and a summary");
  if (koda && data.source && !existsSync(join(koda, data.source))) say(slug, `source ${data.source} is not in Koda`);
  for (const [, href] of text.matchAll(/\]\((\/docs[^)\s]*|#[^)\s]*)\)/g)) {
    const [path, id] = href.split("#");
    const target = path ? path.replace(/^\/docs\/?/, "") : slug;
    if (!target) continue;
    const page = pages.get(target);
    if (!page || !known.has(target)) say(slug, `link to ${href}: no such page`);
    else if (id && !(path ? page.ids : ids).has(id)) say(slug, `link to ${href}: no such heading`);
  }
  for (const [, name] of text.matchAll(/(?:name="|\[")([a-z-]+)"(?=[\s,])/g)) {
    if (!existsSync(join(root, `public/screens/${name}-dark.webp`))) say(slug, `picture ${name} does not exist`);
  }
  if (/ryan-mf-eloy\/koda\b/.test(text)) say(slug, "names the old repository");
}
console.log(problems.length ? problems.join("\n") : `${pages.size} pages, nothing broken`);
process.exitCode = problems.length ? 1 : 0;
