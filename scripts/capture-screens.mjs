#!/usr/bin/env node
/**
 * Takes the screenshots used in the docs and on the landing page from public/live, in both
 * themes, and writes them to public/screens/<name>-<theme>.webp.
 *
 *   node scripts/capture-screens.mjs [name…]
 *
 * Needs Playwright (`npm i -g playwright`) next to the site's own dependencies.
 */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const root = resolve(import.meta.dirname, "..");
const live = join(root, "public/live");
const out = join(root, "public/screens");
mkdirSync(out, { recursive: true });

const screens = {
  home: "/home",
  channel: "/chat/launch",
  chat: "/chat/dm-nova",
  agents: "/agents",
  "agent-new": "/agents/new",
  "agent-memory": "/agents/nova/memory",
  "agent-knowledge": "/agents/nova/knowledge",
  "agent-permissions": "/agents/nova/permissions",
  skills: "/agents/skills",
  tasks: "/tasks",
  "workflow-automations": "/tasks/workflow?tab=automations",
  automations: "/automations",
  automation: "/automations/auto-1",
  changes: "/code/acme-web/changes/wt-checkout",
  pull: "/code/acme-web/pulls/412",
  pipelines: "/code/acme-web/pipelines",
  integrations: "/integrations",
  providers: "/providers",
  reports: "/reports",
  settings: "/settings/appearance",
  "settings-git": "/settings/git",
  "design-system": "/_ds",
};

const only = process.argv.slice(2);
const wanted = Object.entries(screens).filter(([name]) => !only.length || only.includes(name));

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png" };
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  try {
    const body = readFileSync(join(live, path === "/" ? "index.html" : path));
    res.writeHead(200, { "content-type": types[extname(path)] ?? "text/html" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
// Light screens are taken in the morning, dark ones late at night: the app greets accordingly.
const themes = { light: "2026-12-10T09:12:00-03:00", dark: "2026-12-10T23:04:00-03:00" };

async function capture([name, path], theme) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(themes[theme]));
  await page.goto(`${base}/?theme=${theme}&lang=en&platform=mac&live=off#${path}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  const png = await page.screenshot();
  await sharp(png).resize({ width: 2160 }).webp({ quality: 82 }).toFile(join(out, `${name}-${theme}.webp`));
  await context.close();
  console.log(`${name}-${theme}`);
}

const queue = wanted.flatMap((screen) => Object.keys(themes).map((theme) => [screen, theme]));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await capture(...job);
  }),
);
await browser.close();
server.close();
