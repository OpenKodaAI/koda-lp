"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { chapters } from "./schedule";
import { moodOf, useChapter, useDay, useDeeds, useTeammate } from "./store";
import "./ledge.css";

/**
 * The team stands on the status bar. In the hero they are large and fill the window; as the page
 * scrolls they hop down to a small group on the right and act out the rest of the day.
 */
export function Ledge() {
  const chapter = chapters[useChapter()]!;
  const teammate = useTeammate();
  const awake = useMorning();
  const deeds = useDeeds();
  const everyone: TeamAgent[] = teammate
    ? [
        ...team,
        {
          id: "yours",
          name: teammate.name,
          role: teammate.role || "Your teammate",
          line: "Made by you. Along for the ride",
          mood: "idle",
          spec: teammate.spec,
        },
      ]
    : team;

  // Someone joined or left: let the tracker place everyone again.
  useEffect(() => void window.dispatchEvent(new Event("scroll")), [everyone.length]);

  return (
    <aside aria-label="The sample team">
      <ul className="ledge" style={{ "--n": everyone.length } as CSSProperties}>
      {everyone.map((agent, i) => (
        <Walker
          key={agent.id}
          agent={agent}
          index={i}
          count={everyone.length}
          mood={
            i >= awake || (agent.id === "yours" && chapter.id === "run")
              ? "sleeping"
              : moodOf(agent.id, chapter.moods[agent.id] ?? agent.mood, deeds, chapter, chapters)
          }
        />
      ))}
      </ul>
    </aside>
  );
}

/**
 * The page opens at 9:00 with everyone asleep. As the light comes in they wake up, left to right.
 * Returns how many are awake.
 */
function useMorning(): number {
  const reduced = useReducedMotion();
  const day = useDay();
  const [awake, setAwake] = useState(0);
  useEffect(() => {
    setAwake(0);
    if (reduced || window.scrollY > 40) {
      setAwake(Infinity);
      return;
    }
    const timers = team.map((_, i) => setTimeout(() => setAwake((n) => Math.max(n, i + 1)), 650 + i * 210));
    timers.push(setTimeout(() => setAwake(Infinity), 2300));
    return () => timers.forEach(clearTimeout);
  }, [reduced, day]);
  return awake;
}

/** How high each body reaches in its box, so the name sits right above the head. */
const heads: Record<string, number> = { diamond: 0.8, square: 0.74, drop: 0.79, cloud: 0.72, star: 0.76, bean: 0.77, capsule: 0.76, circle: 0.72 };
const hats: Record<string, number> = { crown: 0.86, beanie: 1.02, tophat: 1.04, cap: 0.88, headphones: 0.82, tuft: 0.84 };

function Walker({
  agent,
  index,
  count,
  mood,
}: {
  agent: TeamAgent;
  index: number;
  count: number;
  mood: TeamAgent["mood"];
}) {
  const [reaction, setReaction] = useState<MascotReaction>();
  const [open, setOpen] = useState(false);
  // Someone who is asleep wakes up when you poke them, says so, and dozes off again.
  const [roused, setRoused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const greet = () => {
    if (mood === "sleeping") setRoused(true);
    setReaction((r) => ({ kind: mood === "sleeping" ? "curious" : "happy", key: Number(r?.key ?? 0) + 1 }));
    setOpen(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRoused(false);
      setOpen(false);
    }, 3200);
  };

  return (
    <li
      className={cn("walker", agent.id === "yours" && "walker-new")}
      data-row={index % 2 ? "back" : "front"}
      style={
        {
          "--i": index,
          "--head": Math.max(heads[agent.spec.shape] ?? 0.8, hats[agent.spec.accessory] ?? 0),
        } as CSSProperties
      }
    >
      <button
        type="button"
        className="walker-body"
        aria-label={`${agent.name}, ${agent.role}. ${agent.line}`}
        onClick={greet}
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <Mascot spec={agent.spec} mood={roused ? "idle" : mood} size={208} reaction={reaction} />
      </button>
      <span
        className="walker-note"
        data-open={open}
        data-edge={index === 0 ? "start" : index === count - 1 ? "end" : undefined}
        aria-hidden
      >
        {roused ? "Mm? Five more minutes" : agent.line}
      </span>
      <span className="walker-tag" aria-hidden>
        <b>{agent.name}</b>
        <span>{agent.role}</span>
      </span>
    </li>
  );
}
