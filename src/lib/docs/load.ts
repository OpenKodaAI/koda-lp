import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { evaluate } from "@mdx-js/mdx";
import matter from "gray-matter";
import type { MDXContent } from "mdx/types";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { slugify } from "./slug";

/** Where a feature stands in each build, shown under the title. */
export interface Today {
  /** The browser build, on sample data. */
  browser?: string;
  /** The desktop build, on the real Core. */
  desktop?: string;
}

export interface DocMeta {
  title: string;
  /** The page in two sentences, said by the section's host. */
  summary: string;
  today?: Today;
  /** Route of the screen in the embedded app. */
  live?: string;
  /** The document in the Koda repository this page is based on. */
  source?: string;
}

export interface Heading {
  id: string;
  text: string;
  depth: 2 | 3;
}

interface Node {
  type: string;
  depth?: number;
  value?: string;
  children?: Node[];
  data?: { hProperties?: Record<string, unknown> };
}

const textOf = (node: Node): string => node.value ?? (node.children ?? []).map(textOf).join("");

/** Gives h2 and h3 an id and collects them for "On this page". */
function headingIds(headings: Heading[]) {
  return () => (tree: Node) => {
    const seen = new Map<string, number>();
    for (const node of tree.children ?? []) {
      if (node.type !== "heading" || (node.depth !== 2 && node.depth !== 3)) continue;
      const text = textOf(node);
      const base = slugify(text);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      const id = count ? `${base}-${count + 1}` : base;
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
      headings.push({ id, text, depth: node.depth });
    }
  };
}

const file = (slug: string) => join(process.cwd(), "content/docs", `${slug}.mdx`);

async function read(slug: string): Promise<{ meta: DocMeta; body: string }> {
  const { data, content } = matter(await readFile(file(slug), "utf8"));
  if (typeof data.title !== "string" || typeof data.summary !== "string") {
    throw new Error(`content/docs/${slug}.mdx needs a title and a summary`);
  }
  return { meta: data as DocMeta, body: content };
}

export const loadMeta = async (slug: string): Promise<DocMeta> => (await read(slug)).meta;

export async function loadDoc(slug: string): Promise<{ meta: DocMeta; headings: Heading[]; Content: MDXContent }> {
  const { meta, body } = await read(slug);
  const headings: Heading[] = [];
  const { default: Content } = await evaluate(body, {
    ...runtime,
    remarkPlugins: [remarkGfm, headingIds(headings)],
  });
  return { meta, headings, Content };
}

export interface SearchEntry {
  slug: string;
  /** Anchor of the heading this text sits under; empty for the top of the page. */
  id: string;
  page: string;
  heading: string;
  text: string;
}

/** The page as searchable plain text, one entry per heading. */
export async function searchEntries(slug: string): Promise<SearchEntry[]> {
  const { meta, body } = await read(slug);
  const entries: SearchEntry[] = [{ slug, id: "", page: meta.title, heading: "", text: meta.summary }];
  let fenced = false;
  for (const line of body.split("\n")) {
    if (line.startsWith("```")) {
      fenced = !fenced;
      continue;
    }
    const heading = fenced ? null : /^#{2,3} (.+)$/.exec(line);
    if (heading) {
      const text = heading[1]!.replace(/[`*]/g, "");
      entries.push({ slug, id: slugify(text), page: meta.title, heading: text, text: "" });
      continue;
    }
    const plain = fenced
      ? line
      : line
          .replace(/<[^>]+>/g, " ")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .replace(/[`*|]|^\s*[-:]+$|-{3,}/g, " ");
    const last = entries.at(-1)!;
    last.text = `${last.text} ${plain.trim()}`.replace(/\s+/g, " ").trim();
  }
  return entries;
}
