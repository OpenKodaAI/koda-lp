"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { chapters } from "./schedule";
import { useChapter, useTeammate } from "./store";
import "./ledge.css";

/**
 * The team stands on the status bar. In the hero they are large and fill the window; as the page
 * scrolls they hop down to a small group on the right and act out the rest of the day.
 */
export function Ledge() {
  const chapter = chapters[useChapter()]!;
  const teammate = useTeammate();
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
          mood={agent.id === "yours" ? (chapter.id === "run" ? "sleeping" : "idle") : (chapter.moods[agent.id] ?? agent.mood)}
        />
      ))}
      </ul>
    </aside>
  );
}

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
  const greet = () => setReaction((r) => ({ kind: "happy", key: Number(r?.key ?? 0) + 1 }));

  return (
    <li
      className={cn("walker", agent.id === "yours" && "walker-new")}
      data-row={index % 2 ? "back" : "front"}
      style={{ "--i": index } as CSSProperties}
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
        <Mascot spec={agent.spec} mood={mood} size={208} reaction={reaction} />
      </button>
      <span
        className="walker-note"
        data-open={open}
        data-edge={index === 0 ? "start" : index === count - 1 ? "end" : undefined}
        aria-hidden
      >
        <b>{agent.name}</b> {agent.role}
        <br />
        {agent.line}
      </span>
    </li>
  );
}
