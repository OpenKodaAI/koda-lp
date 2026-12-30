"use client";

import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { mascotPalette } from "../mascots/color";
import { drawPlush, type Part } from "./draw";

/**
 * Fur is drawn one object at a time, in the gaps between frames, starting with what is closest to the
 * middle of the window. Scrolling into a room full of things never stutters: until its turn, an object is
 * a smooth drawing.
 */
interface Job {
  node: HTMLElement;
  run: () => void;
}
const waiting = new Set<Job>();
let busy = false;

const distance = ({ node }: Job) => {
  const box = node.getBoundingClientRect();
  return Math.abs((box.top + box.bottom) / 2 - window.innerHeight / 2);
};

function work(deadline?: IdleDeadline): void {
  do {
    let nearest: Job | undefined;
    let least = Infinity;
    for (const job of waiting) {
      const far = distance(job);
      if (far < least) [nearest, least] = [job, far];
    }
    if (!nearest) {
      busy = false;
      return;
    }
    waiting.delete(nearest);
    nearest.run();
  } while (deadline && !deadline.didTimeout && deadline.timeRemaining() > 7);
  soon();
}

/** While the page is on the move the fur can wait longer: nobody counts hairs in passing. */
let moved = -Infinity;
if (typeof window !== "undefined") window.addEventListener("scroll", () => void (moved = performance.now()), { passive: true });

function soon(): void {
  const timeout = performance.now() - moved < 160 ? 420 : 70;
  if ("requestIdleCallback" in window) window.requestIdleCallback(work, { timeout });
  else setTimeout(work, 20);
}

function whenFree(job: Job): () => void {
  waiting.add(job);
  if (!busy) {
    busy = true;
    soon();
  }
  return () => void waiting.delete(job);
}

/** Room around the object for the tips of its fur, in units. */
const BLEED = 6;

/**
 * An object made of fur and felt. The page's HTML carries a smooth drawing of it; the fur grows in the
 * browser, shortly before it comes into view. Always decorative: name it in the text around it.
 */
export const Plush = memo(function Plush({
  parts,
  box,
  width,
  seed = "plush",
  className,
  style,
}: {
  parts: Part[];
  /** Width and height of the drawing, in units. */
  box: readonly [number, number];
  /** On screen, in pixels. */
  width: number;
  seed?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [w, h] = box;
  const unit = width / w;

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let cancel = () => {};
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        view.disconnect();
        const run = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          node.width = Math.round((w + BLEED * 2) * unit * dpr);
          node.height = Math.round((h + BLEED * 2) * unit * dpr);
          drawPlush(node, parts.map((part) => ({ ...part, d: shift(part.d) })), unit * dpr, seed);
          setDrawn(true);
        };
        cancel = whenFree({ node, run });
      },
      { rootMargin: "1400px 0px" },
    );
    view.observe(node);
    return () => {
      view.disconnect();
      cancel();
    };
  }, [parts, w, h, unit, seed]);

  return (
    <span className={cn("plush", className)} style={{ width, height: h * unit, ...style }} aria-hidden>
      {drawn ? null : (
        <svg viewBox={`0 0 ${w} ${h}`} width={width} height={h * unit}>
          {parts.map((part, i) => (
            <path key={i} d={part.d} fill={part.felt ?? mascotPalette(part.hue ?? "fog").base} />
          ))}
        </svg>
      )}
      <canvas ref={canvas} style={{ inset: -BLEED * unit, width: (w + BLEED * 2) * unit, height: (h + BLEED * 2) * unit }} />
    </span>
  );
});

/** Moves an outline into the bleed. Outlines are written with absolute commands only. */
function shift(d: string): string {
  let axis = 0;
  let command = "";
  return d.replace(/([A-Z])|(-?\d*\.?\d+)/g, (match, letter: string | undefined) => {
    if (letter) {
      command = letter;
      axis = 0;
      return match;
    }
    const at = axis++;
    if (command === "H") return String(Number(match) + BLEED);
    if (command === "V") return String(Number(match) + BLEED);
    if (command === "A") {
      const slot = at % 7;
      return slot < 5 ? ` ${match}` : ` ${Number(match) + BLEED}`;
    }
    return ` ${Number(match) + BLEED}`;
  });
}
