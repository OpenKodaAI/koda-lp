"use client";

import { useSyncExternalStore } from "react";
import type { MascotSpec } from "@/koda/mascots/types";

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

/** The agent a visitor made. It joins the team and is remembered on this device. */
export interface Teammate {
  name: string;
  role: string;
  spec: MascotSpec;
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
