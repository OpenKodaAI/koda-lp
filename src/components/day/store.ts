"use client";

import { useSyncExternalStore } from "react";
import { focusLater } from "@/lib/focus-later";
import type { Effort } from "@/koda/models";
import type { AgentMood, MascotSpec } from "@/koda/mascots/types";
import type { Chapter } from "./schedule";

/** A tiny store: one value, a set of listeners. */
function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** Index of the chapter being read. */
export const chapterStore = createStore(0);

export function useChapter(): number {
  return useSyncExternalStore(chapterStore.subscribe, chapterStore.get, () => 0);
}

/** A time shown on the status bar instead of the page's own, while the night is being dragged. */
export const clockStore = createStore<number | null>(null);

/* ---- What the visitor did today ---- */

export interface Deeds {
  /** Approved pull request #412 on Home. */
  merged: boolean;
  /** Retried Bolt's failed run on Home. */
  retried: boolean;
  /** The answer to Juno's question in the channel. */
  label: "open" | "approve" | "changes";
  /** The permission mode picked at lunch. */
  mode: string;
  /** Rune is standing at a door that asks. */
  atDoor: boolean;
  /** Where the visitor left KODA-41. */
  task: string;
  /** Opened the pull request at the desk. */
  requested: boolean;
  /** The answer given to Rune from the phone, on the way home. */
  migration: "open" | "yes" | "no";
  /** Pulled the switch that stops everyone. */
  halted: boolean;
}

const morning: Deeds = { merged: false, retried: false, label: "open", mode: "ask", atDoor: true, task: "planned", requested: false, migration: "open", halted: false };
const deedStore = createStore<Deeds>(morning);

/** The day remembers: every section, the status bar and tomorrow's digest read from here. */
export function useDeeds(): Deeds {
  return useSyncExternalStore(deedStore.subscribe, deedStore.get, () => morning);
}

export function did(part: Partial<Deeds>): void {
  deedStore.set({ ...deedStore.get(), ...part });
}

/** Which morning this is. It moves on when someone starts the day again. */
const dayStore = createStore(0);
let restarting = false;

export function useDay(): number {
  return useSyncExternalStore(dayStore.subscribe, dayStore.get, () => 0);
}

/** Asks for a new day. It begins once the page is back at the top, where nobody sees the change. */
export function askForNewDay(): void {
  restarting = true;
}

export function beginNewDay(): void {
  if (!restarting) return;
  restarting = false;
  deedStore.set(morning);
  dayStore.set(dayStore.get() + 1);
  // The page above was drawn anew, title included; a keyboard carries on from there.
  focusLater(document.body, "#top h1");
}

const after = (chapter: Chapter, id: string, order: Chapter[]) => order.indexOf(chapter) >= order.findIndex((c) => c.id === id);

/** What is blocked on the visitor at this point of the day. Nobody answers it for them. */
export function waitingOnYou(deeds: Deeds, chapter: Chapter, order: Chapter[]): number {
  return (
    Number(!deeds.merged) +
    Number(deeds.label === "open" && after(chapter, "chat", order)) +
    Number(deeds.atDoor && chapter.id === "lunch") +
    Number(deeds.task === "needs-you" && after(chapter, "tasks", order)) +
    Number(deeds.migration === "open" && after(chapter, "away", order))
  );
}

/** An agent's mood: the schedule's, unless what you did (or did not do) says otherwise. */
export function moodOf(id: string, scheduled: AgentMood, deeds: Deeds, chapter: Chapter, order: Chapter[]): AgentMood {
  if (deeds.halted && scheduled !== "sleeping") return "idle";
  if (id === "juno") {
    // Unanswered, Juno stays up all night.
    if (!deeds.merged || (deeds.label === "open" && after(chapter, "chat", order))) return "waiting";
    return scheduled === "waiting" ? "idle" : scheduled;
  }
  if (id === "bolt" && scheduled === "error" && deeds.retried) return "success";
  if (id === "rune" && chapter.id === "away" && deeds.migration === "open") return "waiting";
  if (id === "rune" && chapter.id === "lunch") return deeds.atDoor ? "waiting" : "thinking";
  return scheduled;
}

/* ---- The agent a visitor made ---- */

/** It joins the team and is remembered on this device. */
export interface Teammate {
  name: string;
  role: string;
  spec: MascotSpec;
  model?: string;
  effort?: Effort;
  access?: Record<string, string>;
  skills?: string[];
  /** Its job, in one sentence. */
  does?: string;
}

const KEY = "koda:teammate";
const teammateStore = createStore<Teammate | null>(null);
let loaded = false;

function load(): Teammate | null {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Teammate | null;
      if (saved?.spec?.shape && saved.spec.hue && typeof saved.name === "string") teammateStore.set(saved);
    } catch {
      // Storage can be blocked or hold something else; the team is simply seven.
    }
  }
  return teammateStore.get();
}

export function useTeammate(): Teammate | null {
  return useSyncExternalStore(teammateStore.subscribe, load, () => null);
}

export function setTeammate(teammate: Teammate | null): void {
  teammateStore.set(teammate);
  try {
    if (teammate) localStorage.setItem(KEY, JSON.stringify(teammate));
    else localStorage.removeItem(KEY);
  } catch {
    // Not saved: it still stays for this visit.
  }
}
