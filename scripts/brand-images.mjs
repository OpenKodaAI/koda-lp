#!/usr/bin/env node
/**
 * Draws the favicon and the share image from the running site, so both always match the mascots.
 *
 *   pnpm build && pnpm start -p 3200 &
 *   node scripts/brand-images.mjs http://localhost:3200
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
const app = resolve(import.meta.dirname, "../src/app");
const url = process.argv[2] ?? "http://localhost:3000";

const browser = await chromium.launch();

// Share image: the hero, with only its first line and the team.
const share = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
await share.goto(url);
await share.addStyleTag({
  content: `
    .titlebar, .statusbar, .hero > :not(h1), nextjs-portal { display: none !important; }
    :root { --titlebar: 12px !important; --statusbar: 36px !important; --gutter: 12px !important; }
    .hero { padding: 76px 64px 0 !important; }
    .hero h1 { font-size: 84px !important; }
    .ledge { --big: .92 !important; --full: 208px; }
  `,
});
await share.waitForTimeout(1200);
await sharp(await share.screenshot()).resize(1200, 630).png({ palette: true, quality: 92 }).toFile(resolve(app, "opengraph-image.png"));

// Favicon: Koda's own character, small enough that the fur is drawn smooth.
const icon = await browser.newPage();
await icon.goto(url);
const svg = await icon.evaluate(() => {
  const source = document.querySelector(".titlebar .km");
  const copy = source.cloneNode(true);
  copy.querySelectorAll(".km-ground").forEach((node) => node.remove());
  for (const node of [copy, ...copy.querySelectorAll("*")]) {
    for (const name of ["class", "style", "data-animate", "data-small", "data-mood", "data-still", "data-offscreen"]) {
      if (name !== "style" || node === copy) node.removeAttribute(name);
    }
  }
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("viewBox", "12 20 76 74");
  copy.removeAttribute("width");
  copy.removeAttribute("height");
  return copy.outerHTML;
});
writeFileSync(resolve(app, "icon.svg"), `${svg}\n`);
await browser.close();
