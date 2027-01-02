"use client";

import { useEffect } from "react";
import { chapters, DAY_END, formatClock, NIGHT_FROM } from "./schedule";
import { beginNewDay, chapterStore, clockStore } from "./store";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Writes a variable on the one element that reads it, and only when it changed. On the root, every
 * scrolled frame would restyle the whole page, down to each hair of the team's fur.
 */
function put(node: HTMLElement | null, name: string, value: string) {
  if (node && node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
}

/**
 * Turns scrolling into the time of day. One listener measures the page, then writes:
 * the clock and the running cost (as text), the chrome's theme, the sun's position (`--day`),
 * and how far the team has walked from the hero to the status bar (`--walk`).
 */
export function DayTracker() {
  useEffect(() => {
    const root = document.documentElement;
    const chrome = document.querySelectorAll<HTMLElement>("[data-chrome]");
    const slot = document.querySelector<HTMLElement>("[data-team-slot]");
    // Live: the phone on the way home has a clock too, and it starts over with every new day.
    const clocks = document.getElementsByClassName("clock-now") as HTMLCollectionOf<HTMLElement>;
    const costs = document.querySelectorAll<HTMLElement>("[data-cost]");
    const sun = document.querySelector<HTMLInputElement>("[data-sun]");
    const night = document.querySelector<HTMLElement>("[data-night]");
    // Live: a teammate made on this page joins later.
    const walkers = document.getElementsByClassName("walker") as HTMLCollectionOf<HTMLElement>;

    const ledge = document.querySelector<HTMLElement>(".ledge");
    const bar = document.querySelector<HTMLElement>(".daybar");
    // Live: the light by day is drawn anew every morning.
    const lights = document.getElementsByClassName("light") as HTMLCollectionOf<HTMLElement>;

    // Live, for the same reason: what goes down and what goes dark on the way home.
    const sunsets = document.getElementsByClassName("sunset") as HTMLCollectionOf<HTMLElement>;
    const AWAY = chapters.findIndex((c) => c.id === "away");

    let tops: number[] = [];
    let end = 0;
    let extra = 0;
    let frame = 0;

    const measure = () => {
      tops = chapters.map((c) => {
        const section = document.getElementById(c.id);
        return section ? section.getBoundingClientRect().top + window.scrollY : 0;
      });
      // When words and team do not fit in one window, the hero is taller than it.
      extra = Math.max(0, (tops[1] ?? 0) - window.innerHeight);
      end = root.scrollHeight - window.innerHeight;
      stand();
      update();
    };

    // The team's place inside the status bar. It moves when the words around it change.
    const stand = () => {
      if (slot) put(ledge, "--slot", `${Math.round(slot.getBoundingClientRect().left)}px`);
    };

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y < 4) beginNewDay();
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
      const looking = current.id === "night" ? clockStore.get() : null;
      const time = formatClock(looking ?? mix(current.at, next?.at ?? DAY_END, t));
      const cost = `$${mix(current.cost, next?.cost ?? current.cost, t).toFixed(2)}`;
      for (const node of Array.from(clocks)) node.textContent = time;
      for (const node of costs) node.textContent = cost;

      chapterStore.set(index);

      // The sun crosses the status bar, one equal stretch per section.
      const passed = (index + t) / chapters.length;
      put(bar, "--sun-at", passed.toFixed(4));
      if (sun) {
        sun.value = String(Math.round(passed * 1000));
        sun.setAttribute("aria-valuetext", `${time}, ${current.label}`);
      }

      // The sun sets while the way home passes through the window.
      const dusk = tops[AWAY]! - window.innerHeight * 0.05;
      const set = clamp((y - dusk) / Math.max(1, tops[NIGHT_FROM]! - window.innerHeight * 0.35 - dusk)).toFixed(4);
      for (const node of Array.from(sunsets)) put(node, "--set", set);

      // The lights go off when the hills are in the window.
      const dark = night ? y + window.innerHeight * 0.95 > tops[NIGHT_FROM]! : false;
      for (const node of chrome) node.dataset.theme = dark ? "dark" : "light";

      if (lights[0]) put(lights[0], "--day", clamp(y / Math.max(1, tops[NIGHT_FROM]!)).toFixed(4));

      // Until the hero's floor reaches the status bar the team moves with the page.
      const sink = Math.max(0, extra - y);
      put(ledge, "--sink", `${sink}px`);
      ledge?.toggleAttribute("data-sunk", sink > 0);

      // Then it hops down to the status bar one by one while the hero leaves.
      const distance = window.innerHeight * 0.42;
      Array.from(walkers).forEach((walker, i) => {
        const p = clamp((y - extra - 40 - i * distance * 0.09) / distance);
        const eased = p * p * (3 - 2 * p);
        put(walker, "--walk", eased.toFixed(4));
        put(walker, "--hop", `${(-Math.sin(Math.PI * p) * 70).toFixed(1)}px`);
      });
    };

    // Dragging the sun is the same journey the other way round.
    const drag = () => {
      if (!sun) return;
      const passed = (Number(sun.value) / 1000) * chapters.length;
      const index = Math.min(chapters.length - 1, Math.floor(passed));
      const start = (i: number) => (i === 0 ? 0 : tops[i]! - window.innerHeight * 0.38);
      const from = start(index);
      const to = index + 1 < chapters.length ? start(index + 1) : end;
      window.scrollTo({ top: mix(from, to, passed - index), behavior: "instant" });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    const around = new ResizeObserver(stand);
    for (const node of bar?.children ?? []) around.observe(node);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    sun?.addEventListener("input", drag);
    const unsubscribe = clockStore.subscribe(schedule);
    measure();
    return () => {
      resize.disconnect();
      around.disconnect();
      unsubscribe();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      sun?.removeEventListener("input", drag);
    };
  }, []);

  return null;
}
