"use client";

import { useEffect } from "react";
import { chapters, DAY_END, formatClock, NIGHT_FROM } from "./schedule";
import { chapterStore } from "./store";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Turns scrolling into the time of day. One listener measures the page, then writes:
 * the clock and the running cost (as text), the chrome's theme, the sun's position (`--day`),
 * and how far the team has walked from the hero to the status bar (`--walk`).
 */
export function DayTracker() {
  useEffect(() => {
    const root = document.documentElement;
    const chrome = document.querySelector<HTMLElement>("[data-chrome]");
    const clocks = document.querySelectorAll<HTMLElement>("[data-clock]");
    const costs = document.querySelectorAll<HTMLElement>("[data-cost]");
    const day = document.querySelector<HTMLElement>("[data-day]");
    const night = document.querySelector<HTMLElement>("[data-night]");
    // Live: a teammate made on this page joins later.
    const walkers = document.getElementsByClassName("walker") as HTMLCollectionOf<HTMLElement>;
    const sections = chapters.map((c) => document.getElementById(c.id));

    let tops: number[] = [];
    let end = 0;
    let frame = 0;

    const measure = () => {
      tops = sections.map((s) => (s ? s.getBoundingClientRect().top + window.scrollY : 0));
      end = root.scrollHeight - window.innerHeight;
      update();
    };

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      // A chapter starts when its top passes the upper third of the window.
      const reading = y + window.innerHeight * 0.38;
      let index = 0;
      for (let i = 0; i < tops.length; i++) if (reading >= tops[i]!) index = i;
      if (y >= end - 4) index = chapters.length - 1;

      const current = chapters[index]!;
      const next = chapters[index + 1];
      const from = index === 0 ? 0 : tops[index]! - window.innerHeight * 0.38;
      const to = next ? tops[index + 1]! - window.innerHeight * 0.38 : end;
      const t = clamp((y - from) / Math.max(1, to - from));
      const time = formatClock(mix(current.at, next?.at ?? DAY_END, t));
      const cost = `$${mix(current.cost, next?.cost ?? current.cost, t).toFixed(2)}`;
      for (const node of clocks) node.textContent = time;
      for (const node of costs) node.textContent = cost;

      chapterStore.set(index);

      // The lights go off when the dusk band is half way up the window.
      const dark = night ? y + window.innerHeight * 0.5 > tops[NIGHT_FROM]! - window.innerHeight * 0.35 : false;
      if (chrome) chrome.dataset.theme = dark ? "dark" : "light";

      if (day && night) {
        root.style.setProperty("--day", clamp(y / Math.max(1, tops[NIGHT_FROM]!)).toFixed(4));
      }

      // The team hops down to the status bar one by one while the hero leaves.
      const distance = window.innerHeight * 0.42;
      Array.from(walkers).forEach((walker, i) => {
        const p = clamp((y - 40 - i * distance * 0.09) / distance);
        const eased = p * p * (3 - 2 * p);
        walker.style.setProperty("--walk", eased.toFixed(4));
        walker.style.setProperty("--hop", `${(-Math.sin(Math.PI * p) * 70).toFixed(1)}px`);
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return null;
}
