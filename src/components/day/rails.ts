/**
 * The team's workflow drawn as what it is: a Git graph. Work leaves the main line on a branch, waits on a
 * siding when it needs you, and comes back to main when it merges.
 */
export interface Stop {
  x: number;
  y: number;
}

export interface Map {
  box: readonly [number, number];
  stops: Record<string, Stop>;
  /** Tracks by the two states they join. */
  tracks: { from: string; to: string; d: string; line: "main" | "branch" | "siding" }[];
  /** Main before the first stop and after the last. */
  ends: string[];
}

export const wideMap: Map = {
  box: [1150, 400],
  stops: {
    planned: { x: 96, y: 322 },
    "in-progress": { x: 352, y: 180 },
    "needs-you": { x: 520, y: 70 },
    "in-review": { x: 676, y: 180 },
    staging: { x: 884, y: 322 },
    done: { x: 1066, y: 322 },
  },
  tracks: [
    { from: "planned", to: "in-progress", line: "branch", d: "M96 322 H170 C240 322 232 180 302 180 H352" },
    { from: "in-progress", to: "in-review", line: "branch", d: "M352 180 H676" },
    { from: "in-review", to: "staging", line: "branch", d: "M676 180 H722 C792 180 784 322 854 322 H884" },
    { from: "in-progress", to: "needs-you", line: "siding", d: "M352 180 H378 C438 180 420 70 480 70 H520" },
    { from: "needs-you", to: "in-review", line: "siding", d: "M520 70 H552 C612 70 594 180 650 180 H676" },
    { from: "planned", to: "staging", line: "main", d: "M96 322 H884" },
    { from: "staging", to: "done", line: "main", d: "M884 322 H1066" },
  ],
  ends: ["M0 322 H96", "M1066 322 H1150"],
};

export const tallMap: Map = {
  box: [345, 700],
  stops: {
    planned: { x: 48, y: 66 },
    "in-progress": { x: 108, y: 186 },
    "needs-you": { x: 164, y: 300 },
    "in-review": { x: 108, y: 414 },
    staging: { x: 48, y: 534 },
    done: { x: 48, y: 646 },
  },
  tracks: [
    { from: "planned", to: "in-progress", line: "branch", d: "M48 66 V84 C48 134 108 116 108 166 V186" },
    { from: "in-progress", to: "in-review", line: "branch", d: "M108 186 V414" },
    { from: "in-review", to: "staging", line: "branch", d: "M108 414 V434 C108 484 48 466 48 516 V534" },
    { from: "in-progress", to: "needs-you", line: "siding", d: "M108 186 V204 C108 254 164 236 164 284 V300" },
    { from: "needs-you", to: "in-review", line: "siding", d: "M164 300 V318 C164 366 108 348 108 398 V414" },
    { from: "planned", to: "staging", line: "main", d: "M48 66 V534" },
    { from: "staging", to: "done", line: "main", d: "M48 534 V646" },
  ],
  ends: ["M48 0 V66", "M48 646 V700"],
};

/** The way from one state to another along the tracks, preferring the branch over a short cut on main. */
export function route(map: Map, from: string, to: string): { d: string; back: boolean }[] {
  const queue: { at: string; way: { d: string; back: boolean }[] }[] = [{ at: from, way: [] }];
  const seen = new Set([from]);
  while (queue.length) {
    const { at, way } = queue.shift()!;
    if (at === to) return way;
    for (const track of map.tracks) {
      if (track.from === "planned" && track.to === "staging") continue;
      const next = track.from === at ? track.to : track.to === at ? track.from : undefined;
      if (!next || seen.has(next)) continue;
      seen.add(next);
      queue.push({ at: next, way: [...way, { d: track.d, back: track.to === at }] });
    }
  }
  return [];
}
