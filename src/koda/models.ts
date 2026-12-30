import type { Brand } from "./brands";
import list from "./models.json";

/** Koda's effort ladder, cheapest first. A model offers the part of it that its provider accepts. */
export const effortLadder = ["none", "minimal", "low", "medium", "high", "xhigh", "max"] as const;
export type Effort = (typeof effortLadder)[number];

export interface Model {
  id: string;
  name: string;
  from: string;
  brand: Brand;
  efforts: Effort[];
  /** The level the provider uses when none is asked for. */
  start: Effort | null;
}

/** Written by scripts/sync-models.mjs from models.dev, the catalogue Koda uses. */
export const models = list as Model[];

const rank = (level: Effort) => effortLadder.indexOf(level);

/** The level a model gets when it does not have the one you were using: the nearest, as Koda rounds it. */
export function nearestEffort(wanted: Effort, efforts: Effort[]): Effort {
  if (!efforts.length || efforts.includes(wanted)) return wanted;
  const thinking = wanted === "none" ? efforts : efforts.filter((level) => level !== "none");
  return (thinking.length ? thinking : efforts).reduce((best, level) => {
    const gap = Math.abs(rank(level) - rank(wanted)) - Math.abs(rank(best) - rank(wanted));
    return gap < 0 || (gap === 0 && rank(level) < rank(best)) ? level : best;
  });
}
