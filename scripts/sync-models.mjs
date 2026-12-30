#!/usr/bin/env node
/**
 * Writes src/koda/models.json: the models the page lets you try, with the effort levels each one
 * accepts. The levels come from models.dev, the catalogue Koda itself downloads once a day, and are
 * mapped the way Koda maps them (a model whose reasoning can be switched off gets "none").
 *
 *   node scripts/sync-models.mjs            refresh the file
 *   node scripts/sync-models.mjs --check    fail if the file no longer matches the catalogue
 *
 * `start` is the level the provider uses when none is asked for. The catalogue does not carry it, so
 * it is written here by hand, from the page in `docs`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ladder = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];

const picks = [
  { provider: "anthropic", model: "claude-sonnet-5-6", brand: "claude", from: "Anthropic", start: "medium", docs: "https://platform.claude.com/docs/en/build-with-claude/effort" },
  { provider: "openai", model: "gpt-6.3-astra", brand: "openai", from: "OpenAI", start: "medium", docs: "https://developers.openai.com/api/docs/models/gpt-6.3-astra" },
  { provider: "google", model: "gemini-4-neon", brand: "gemini", from: "Google", start: "high", docs: "https://ai.google.dev/gemini-api/docs/generate-content/thinking" },
  { provider: "xai", model: "grok-4.7", brand: "grok", from: "xAI", start: "high", docs: "https://docs.x.ai/developers/models/grok-4.7" },
  { provider: "mistral", model: "mistral-large-4", brand: "mistral", from: "Mistral", start: "high", docs: "https://docs.mistral.ai/inference/conversations/reasoning" },
  { provider: "deepseek", model: "deepseek-v4-pro", brand: "deepseek", from: "DeepSeek", start: "high", docs: "https://api-docs.deepseek.com/guides/thinking_mode/" },
  { provider: "anthropic", model: "claude-haiku-5-5", brand: "claude", from: "Anthropic, small and quick", start: "medium", docs: "https://platform.claude.com/docs/en/build-with-claude/effort" },
  { provider: "lmstudio", model: "qwen/qwen3-coder-30b", brand: "qwen", from: "On your computer, through Ollama", start: null, docs: "https://ollama.com/library/qwen3-coder" },
];

const file = resolve(import.meta.dirname, "../src/koda/models.json");
const response = await fetch("https://models.dev/api.json");
if (!response.ok) throw new Error(`models.dev answered ${response.status}`);
const catalogue = await response.json();

const models = picks.map(({ provider, model, brand, from, start, docs }) => {
  const entry = catalogue[provider]?.models[model];
  if (!entry) throw new Error(`${provider}/${model} is not in the catalogue any more. Pick its successor.`);
  if (entry.status === "deprecated") console.warn(`${provider}/${model} is deprecated. Pick its successor.`);
  const options = entry.reasoning_options ?? [];
  const levels = new Set(options.filter((o) => o.type === "effort").flatMap((o) => o.values));
  if (options.some((o) => o.type === "toggle")) {
    levels.add("none");
    // Only a switch: on is "high", as in Koda.
    if (levels.size === 1) levels.add("high");
  }
  const efforts = ladder.filter((level) => levels.has(level));
  if (start && !efforts.includes(start)) throw new Error(`${model} no longer has "${start}". Check ${docs}`);
  return { id: model, name: entry.name, from, brand, efforts, start, docs };
});

const next = `${JSON.stringify(models, null, 2)}\n`;
if (process.argv.includes("--check")) {
  const same = readFileSync(file, "utf8") === next;
  console.log(same ? "Every model and effort level matches the catalogue." : "Out of date: run node scripts/sync-models.mjs");
  process.exit(same ? 0 : 1);
}
writeFileSync(file, next);
for (const m of models) console.log(m.name.padEnd(20), m.efforts.join(" ") || "no effort control", m.start ? `(starts at ${m.start})` : "");
