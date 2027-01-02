import type { AgentMood } from "@/koda/mascots/types";

/**
 * The landing page is one working day. Every section happens at a time, and the team on the
 * status bar behaves accordingly.
 */
export interface Chapter {
  /** The section's id, also its anchor. */
  id: string;
  /** Minutes since midnight when the section's top reaches the top of the window. */
  at: number;
  label: string;
  moods: Partial<Record<string, AgentMood>>;
  running: number;
  needsYou: number;
  /** What the sample day has cost so far, in dollars. It ends on the app's own sample figure. */
  cost: number;
}

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

export const chapters: Chapter[] = [
  {
    id: "top",
    at: h(9),
    label: "Morning",
    moods: { nova: "speaking" },
    running: 2,
    needsYou: 1,
    cost: 0.4,
  },
  {
    id: "home",
    at: h(9, 5),
    label: "Home",
    moods: { nova: "working", rune: "thinking", juno: "waiting", bolt: "error", pixel: "idle" },
    running: 2,
    needsYou: 1,
    cost: 0.92,
  },
  {
    id: "chat",
    at: h(9, 40),
    label: "Chat",
    moods: { nova: "idle", rune: "speaking", juno: "working", echo: "speaking", bolt: "idle", pixel: "idle" },
    running: 3,
    needsYou: 0,
    cost: 2.18,
  },
  {
    id: "hire",
    at: h(11, 15),
    label: "Hire",
    moods: { nova: "idle", rune: "working", juno: "idle", echo: "idle", bolt: "working", pixel: "success" },
    running: 2,
    needsYou: 0,
    cost: 4.05,
  },
  {
    id: "lunch",
    at: h(12, 30),
    label: "Lunch",
    moods: { nova: "idle", rune: "waiting", juno: "idle", echo: "sleeping", bolt: "working", pixel: "idle" },
    running: 1,
    needsYou: 1,
    cost: 5.9,
  },
  {
    id: "tasks",
    at: h(14),
    label: "Tasks",
    moods: { nova: "thinking", rune: "working", juno: "waiting", echo: "idle", bolt: "idle", pixel: "working" },
    running: 3,
    needsYou: 1,
    cost: 7.71,
  },
  {
    id: "code",
    at: h(16, 20),
    label: "Code",
    moods: { nova: "idle", rune: "success", juno: "thinking", echo: "sleeping", bolt: "working", pixel: "idle" },
    running: 2,
    needsYou: 0,
    cost: 11.3,
  },
  {
    id: "away",
    at: h(17, 40),
    label: "Away",
    moods: { nova: "idle", rune: "working", juno: "working", echo: "speaking", bolt: "working", pixel: "sleeping" },
    running: 3,
    needsYou: 1,
    cost: 12.4,
  },
  {
    id: "night",
    at: h(18, 40),
    label: "Night",
    moods: { nova: "sleeping", rune: "sleeping", juno: "sleeping", echo: "sleeping", bolt: "working", pixel: "sleeping" },
    running: 1,
    needsYou: 0,
    cost: 13.2,
  },
  {
    id: "cost",
    at: h(21),
    label: "Cost",
    moods: { nova: "sleeping", rune: "idle", juno: "sleeping", echo: "idle", bolt: "idle", pixel: "sleeping" },
    running: 0,
    needsYou: 0,
    cost: 14.1,
  },
  {
    id: "live",
    at: h(22, 30),
    label: "Try it",
    moods: { nova: "speaking", rune: "idle", juno: "idle", echo: "idle", bolt: "idle", pixel: "idle", sage: "idle" },
    running: 1,
    needsYou: 0,
    cost: 14.4,
  },
  {
    id: "keep",
    at: h(23, 5),
    label: "Private",
    moods: { nova: "sleeping", rune: "sleeping", juno: "sleeping", echo: "sleeping", bolt: "idle", pixel: "sleeping", sage: "working" },
    running: 1,
    needsYou: 0,
    cost: 14.55,
  },
  {
    id: "run",
    at: h(23, 40),
    label: "Run it",
    moods: { nova: "sleeping", rune: "sleeping", juno: "sleeping", echo: "sleeping", bolt: "sleeping", pixel: "sleeping" },
    running: 0,
    needsYou: 0,
    cost: 14.62,
  },
];

/** From this chapter on, the lights are off. */
export const NIGHT_FROM = chapters.findIndex((c) => c.id === "night");
/** When the page ends. */
export const DAY_END = h(23, 58);

export function formatClock(minutes: number): string {
  const total = Math.max(0, Math.floor(minutes)) % (24 * 60);
  const hours = Math.floor(total / 60);
  return `${hours}:${String(total % 60).padStart(2, "0")}`;
}
