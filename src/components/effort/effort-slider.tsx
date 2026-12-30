"use client";

import { type CSSProperties } from "react";
import type { Effort } from "@/koda/models";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import "./effort.css";

export type { Effort };

export const effortNames: Record<Effort, string> = {
  none: "None",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

/** The app's own words for each level. */
export const effortNotes: Record<Effort, string> = {
  none: "Answers without a reasoning phase. Fastest and cheapest.",
  minimal: "Barely deliberates. For trivial, well-defined steps.",
  low: "Answers quickly with little deliberation. Best for routine, well-defined work.",
  medium: "Thinks before acting on anything non-trivial. A good default for most agents.",
  high: "Plans carefully and double-checks its work. Slower and uses more tokens.",
  xhigh: "Reasons at length and checks its work twice. Slow and token-hungry.",
  max: "Explores alternatives before committing. For hard problems where quality beats speed.",
};

/** The look of a step comes from its place on the track, so the last level of any model glows. */
function tone(index: number, count: number): "low" | "medium" | "high" | "max" {
  const last = count - 1;
  if (last <= 0) return "medium";
  if (index >= last) return "max";
  const ratio = index / last;
  return ratio >= 2 / 3 ? "high" : ratio >= 1 / 3 ? "medium" : "low";
}

/**
 * Koda's effort control (design-system/primitives/EffortSlider): exactly the levels the model has.
 * The dither gets denser with the level, and at the last one it flows. Drawn over a native range input.
 */
export function EffortSlider({
  levels,
  value,
  start,
  onChange,
  id,
}: {
  levels: Effort[];
  value: Effort;
  /** The provider's own default, marked on the track. */
  start?: Effort | null;
  onChange: (effort: Effort) => void;
  id: string;
}) {
  const reduced = useReducedMotion();
  const index = Math.max(0, levels.indexOf(value));
  const last = Math.max(1, levels.length - 1);
  const look = tone(index, levels.length);
  return (
    <div
      className="effort-slider"
      data-level={look}
      data-count={levels.length}
      data-reduced={reduced || undefined}
      style={{ "--effort-ratio": index / last } as CSSProperties}
    >
      <div className="effort-track">
        <div className="effort-fill">
          <span className="effort-dither" />
          <span className="effort-dither effort-dither-dense" />
          {look === "max" ? <span className="effort-flow" /> : null}
        </div>
        {levels.map((level, i) => (
          <span key={level} className="effort-step" data-on={i <= index || undefined} style={{ "--effort-step": i / last } as CSSProperties} />
        ))}
        <span className="effort-thumb" />
        <input
          id={id}
          type="range"
          min={0}
          max={levels.length - 1}
          step={1}
          value={index}
          aria-valuetext={`${effortNames[value]}${value === start ? ", the provider's default" : ""}`}
          onChange={(event) => onChange(levels[Number(event.target.value)]!)}
        />
      </div>
      <div className="effort-marks" aria-hidden>
        {levels.map((level, i) => (
          <span
            key={level}
            className="effort-mark"
            data-current={i === index || undefined}
            data-start={level === start || undefined}
            style={{ "--effort-step": i / last } as CSSProperties}
          >
            {effortNames[level]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function EffortPill({ effort, levels }: { effort: Effort; levels: Effort[] }) {
  return (
    <span className="effort-pill" data-level={tone(levels.indexOf(effort), levels.length)}>
      {effortNames[effort]}
    </span>
  );
}

/** How far a model's effort goes, as dots: one per level, the current one filled. */
export function EffortRange({ levels, value }: { levels: Effort[]; value?: Effort }) {
  if (!levels.length) return null;
  const at = value ? levels.indexOf(value) : -1;
  return (
    <span className="effort-range" aria-hidden>
      {levels.map((level, i) => (
        <i key={level} data-on={i <= at || undefined} />
      ))}
    </span>
  );
}
