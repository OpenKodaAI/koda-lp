"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { chapters } from "./schedule";
import { moodOf, useChapter, useDay, useDeeds, useTeammate } from "./store";
import "./ledge.css";

/** What they say to each other while the hero is open. Once, then everyone gets on with it. */
const chatter: [id: string, line: string][] = [
  ["nova", "Morning, team. We launch on Friday"],
  ["bolt", "Main is red again. The cart test"],
  ["rune", "Not me. Probably"],
  ["echo", "Nobody else launches on Friday. I checked"],
  ["pixel", "I made four posters. Four!"],
  ["juno", "PR #412 needs a yes. Not from us"],
];

/** Where to find each of them on this page. */
const places: Record<string, [href: string, label: string]> = {
  nova: ["#home", "See the plan"],
  rune: ["#code", "Read the code"],
  echo: ["#chat", "Ask in the channel"],
  juno: ["#home", "Answer Juno"],
  pixel: ["#hire", "Make a teammate"],
  bolt: ["#night", "See the night shift"],
  sage: ["/docs", "Open the docs"],
  yours: ["#hire", "Change the look"],
};

/** In the hero someone speaks every few seconds. Returns who, and what. */
function useChatter(on: boolean): [id: string, line: string] | undefined {
  const [turn, setTurn] = useState(-1);
  useEffect(() => {
    if (!on) {
      setTurn(-1);
      return;
    }
    const timers = chatter.flatMap((_, i) => [
      setTimeout(() => setTurn(i), 1200 + i * 3300),
      setTimeout(() => setTurn((now) => (now === i ? -1 : now)), 1200 + i * 3300 + 2700),
    ]);
    return () => timers.forEach(clearTimeout);
  }, [on]);
  return chatter[turn];
}

/**
 * The team stands on the status bar. In the hero they are large and fill the window; as the page
 * scrolls they hop down to a small group on the right and act out the rest of the day.
 */
export function Ledge() {
  const chapter = chapters[useChapter()]!;
  const teammate = useTeammate();
  const awake = useMorning();
  const deeds = useDeeds();
  const reduced = useReducedMotion();
  const talking = useChatter(!reduced && awake === Infinity && chapter.id === "top" && !deeds.merged);
  /** Their line, once you have dealt with it. */
  const lineOf = (agent: TeamAgent) =>
    agent.id === "juno" && deeds.merged ? "PR #412 is in. Thank you" : agent.id === "bolt" && deeds.retried ? "Main is green again" : agent.line;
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
          line={lineOf(agent)}
          says={talking?.[0] === agent.id ? talking[1] : undefined}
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
  line,
  says,
  mood,
}: {
  agent: TeamAgent;
  index: number;
  line: string;
  /** Said out loud to the others. */
  says?: string;
  mood: TeamAgent["mood"];
}) {
  const [reaction, setReaction] = useState<MascotReaction>();
  const [open, setOpen] = useState(false);
  // Pressed: the note stays for a while and offers a way there.
  const [pinned, setPinned] = useState(false);
  const note = useRef<HTMLSpanElement>(null);
  // Someone who is asleep wakes up when you poke them, says so, and dozes off again.
  const [roused, setRoused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const greet = () => {
    if (mood === "sleeping") setRoused(true);
    setReaction((r) => ({ kind: mood === "sleeping" ? "curious" : "happy", key: Number(r?.key ?? 0) + 1 }));
    setOpen(true);
    setPinned(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRoused(false);
      setPinned(false);
      setOpen(false);
    }, 5200);
  };

  const text = roused ? "Mm? Five more minutes" : open || pinned || !says ? line : says;
  const shown = open || pinned || Boolean(says);
  // Bubbles are as wide as their words, and stay inside the window.
  useLayoutEffect(() => {
    const node = note.current;
    if (!node || !shown) return;
    node.style.setProperty("--shift", "0px");
    const box = node.getBoundingClientRect();
    const edge = document.documentElement.clientWidth > 640 ? 24 : 12;
    const shift = Math.max(edge - box.left, 0) + Math.min(document.documentElement.clientWidth - edge - box.right, 0);
    node.style.setProperty("--shift", `${Math.round(shift)}px`);
  }, [shown, text, pinned]);
  const [href, label] = places[agent.id] ?? places.nova!;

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
        aria-label={`${agent.name}, ${agent.role}. ${line}`}
        onClick={greet}
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <Mascot spec={agent.spec} mood={roused ? "idle" : says && mood !== "sleeping" ? "speaking" : mood} size={208} reaction={reaction} />
      </button>
      <span ref={note} className="walker-note" data-open={shown} data-pinned={pinned}>
        <span aria-hidden>{text}</span>
        {pinned ? (
          <a href={href} onClick={() => setPinned(false)}>
            {label}
          </a>
        ) : null}
      </span>
      <span className="walker-tag" aria-hidden>
        <b>{agent.name}</b>
        <span>{agent.role}</span>
      </span>
    </li>
  );
}
