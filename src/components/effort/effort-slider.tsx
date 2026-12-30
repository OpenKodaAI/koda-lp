"use client";

import { type CSSProperties } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import "./effort.css";

export type Effort = "off" | "low" | "medium" | "high" | "max";

export const effortNames: Record<Effort, string> = { off: "Off", low: "Low", medium: "Medium", high: "High", max: "Max" };

/** The app's own words for each level. */
export const effortNotes: Record<Effort, string> = {
  off: "Answers without a reasoning phase. Fastest and cheapest.",
  low: "Answers quickly with little deliberation. Best for routine, well-defined work.",
  medium: "Thinks before acting on anything non-trivial. A good default for most agents.",
  high: "Plans carefully and double-checks its work. Slower and uses more tokens.",
  max: "Explores alternatives before committing. For hard problems where quality beats speed.",
};

/**
 * Koda's effort control (design-system/primitives/EffortSlider): the dither gets denser with the
 * level, and at Max it flows. Drawn over a native range input.
 */
export function EffortSlider({ levels, value, onChange, id }: { levels: Effort[]; value: Effort; onChange: (effort: Effort) => void; id: string }) {
  const reduced = useReducedMotion();
  const index = Math.max(0, levels.indexOf(value));
  const last = Math.max(1, levels.length - 1);
  const tone = value === "off" ? "low" : value;
  return (
    <div
      className="effort-slider"
      data-level={tone}
      data-reduced={reduced || undefined}
      style={{ "--effort-ratio": index / last } as CSSProperties}
    >
      <div className="effort-track">
        <div className="effort-fill">
          <span className="effort-dither" />
          <span className="effort-dither effort-dither-dense" />
          {value === "max" ? <span className="effort-flow" /> : null}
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
          aria-valuetext={effortNames[value]}
          onChange={(event) => onChange(levels[Number(event.target.value)]!)}
        />
      </div>
      <div className="effort-marks" aria-hidden>
        {levels.map((level, i) => (
          <span key={level} className="effort-mark" data-current={i === index || undefined} style={{ "--effort-step": i / last } as CSSProperties}>
            {effortNames[level]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function EffortPill({ effort }: { effort: Effort }) {
  return (
    <span className="effort-pill" data-level={effort}>
      {effortNames[effort]}
    </span>
  );
}
