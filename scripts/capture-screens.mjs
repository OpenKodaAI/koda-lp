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

/** In the pages of the app, press the button or the tab with this name. */
const press = (name, role = "button") => (page) => page.getByRole("main").getByRole(role, { name }).first().click();

/** name: route, or [route, what to do before the picture]. */
const desk = {
  home: "/home",
  inbox: "/inbox",
  welcome: "/welcome",
  channel: "/chat/launch",
  chat: "/chat/dm-rune",
  session: "/chat/s-eu-promo",
  composer: ["/chat/launch", (page) => page.locator('main button[aria-label^="Permissions"]').last().click()],
  agents: "/agents",
  agent: "/agents/nova",
  "agent-new": ["/agents/new", (page) => page.getByRole("textbox", { name: "What it does" }).fill("Reviews pull requests carefully and kindly")],
  "agent-memory": "/agents/nova?section=memory",
  "agent-knowledge": "/agents/nova?section=knowledge",
  "agent-permissions": "/agents/nova?section=permissions",
  skills: "/agents/skills",
  tasks: "/tasks",
  task: "/tasks/task-1",
  workflow: "/tasks/workflow",
  "workflow-automations": "/tasks/workflow?tab=automations",
  automations: "/automations",
  automation: "/automations/auto-1",
  changes: "/code/acme-web/changes/wt-checkout",
  pull: "/code/acme-web/pulls/412",
  pipelines: "/code/acme-web/pipelines",
  terminal: "/code/acme-web/terminal",
  integrations: "/integrations",
  providers: "/providers",
  "providers-roles": ["/providers", (page) => page.getByRole("main").getByRole("tab").nth(1).click()],
  reports: "/reports",
  "reports-limits": ["/reports", press("Limits", "tab")],
  search: ["/home", (page) => page.keyboard.press("Meta+k")],
  settings: "/settings/appearance",
  "settings-git": "/settings/git",
  "settings-safety": "/settings/safety",
  "settings-computer": "/settings/computer",
  "settings-privacy": "/settings/privacy",
  hosts: "/settings/hosts",
  remote: [
    "/settings/remote",
    async (page) => {
      await page.getByRole("main").getByRole("radio", { name: "Tailscale" }).click();
      await page.getByRole("switch", { name: "Allow remote access" }).click();
    },
  ],
  pairing: [
    "/settings/remote",
    async (page) => {
      await page.getByRole("switch", { name: "Allow remote access" }).click();
      await page.getByRole("button", { name: "Pair a device" }).click();
      await page.getByRole("img", { name: "QR code to pair a device" }).waitFor();
    },
  ],
  "design-system": "/_ds",
};

/** The same build in the hand: its own layout, five places at the thumb. */
const phone = {
  "phone-home": "/home",
  "phone-inbox": "/inbox",
  "phone-chat": "/chat/launch",
  "phone-tasks": "/tasks",
};

const screens = { ...desk, ...phone };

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

async function capture([name, to], theme) {
  const hand = name in phone;
  const [path, act] = Array.isArray(to) ? to : [to];
  const context = await browser.newContext({
    viewport: hand ? { width: 393, height: 852 } : { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    ...(hand ? { isMobile: true, hasTouch: true } : {}),
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(themes[theme]));
  await page.goto(`${base}/?theme=${theme}&lang=en&platform=mac&live=off#${path}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  if (act) {
    await act(page);
    await page.waitForTimeout(700);
  }
  const png = await page.screenshot();
  await sharp(png).resize({ width: hand ? 786 : 2160 }).webp({ quality: 82 }).toFile(join(out, `${name}-${theme}.webp`));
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
