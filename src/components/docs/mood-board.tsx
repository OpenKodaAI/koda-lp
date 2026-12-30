"use client";

import { useState } from "react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { team } from "@/koda/team";
import { cn } from "@/lib/cn";

const moods: [AgentMood, string, string][] = [
  ["idle", "Idle", "Blinks, looks around and follows your pointer. Free to take work."],
  ["thinking", "Thinking", "Eyes drift up and scan side to side. The model is reasoning."],
  ["working", "Working", "Quick reading hops and a steady bob. A tool is running."],
  ["speaking", "Replying", "Nods in uneven phrases while the answer streams in."],
  ["waiting", "Needs you", "Wide eyes, straight at you, with a badge. Blocked on your decision."],
  ["success", "Done", "A happy squint and a hop every few seconds."],
  ["error", "Failed", "One shake, dizzy, then settles into sad."],
  ["sleeping", "Asleep", "Flat eyes and slow, deep breaths."],
];

/** Pick a mood and the whole team acts it out. */
export function MoodBoard() {
  const [mood, setMood] = useState<AgentMood>("waiting");
  const [reaction, setReaction] = useState<MascotReaction>();
  const [, , note] = moods.find(([id]) => id === mood)!;
  return (
    <div className="moods">
      <div className="moods-stage">
        {team.map((agent) => (
          <Mascot key={agent.id} spec={agent.spec} mood={mood} size={84} reaction={reaction} />
        ))}
      </div>
      <p role="status">{note}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5" role="group" aria-label="Moods">
        {moods.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === mood}
            className={cn("btn btn-sm", id === mood ? "btn-primary" : "btn-quiet")}
            onClick={() => setMood(id)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-sm btn-quiet"
          onClick={() => setReaction((r) => ({ kind: "happy", key: Number(r?.key ?? 0) + 1 }))}
        >
          Say hi
        </button>
      </div>
    </div>
  );
}
