"use client";

import { useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { GitPullRequest } from "lucide-react";
import { StateGlyph, type StateKind } from "@/components/state-glyph";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Section } from "./section";

interface WorkflowState {
  id: string;
  name: string;
  kind: StateKind;
  hue?: number;
}

/** The sample team's workflow. "Staging" is a state the team added. */
const states: WorkflowState[] = [
  { id: "planned", name: "Planned", kind: "planned" },
  { id: "needs-you", name: "Needs you", kind: "needs-you", hue: 75 },
  { id: "in-progress", name: "In progress", kind: "in-progress", hue: 85 },
  { id: "in-review", name: "In review", kind: "in-review", hue: 245 },
  { id: "staging", name: "Staging", kind: "in-review", hue: 300 },
  { id: "done", name: "Done", kind: "done", hue: 155 },
];

/** The workflow's rules, as they come in the sample workspace. */
const events: { label: string; past: string; to: string; mood: AgentMood }[] = [
  { label: "Rune starts working", past: "agent started working", to: "in-progress", mood: "working" },
  { label: "Rune asks a question", past: "agent needs your answer", to: "needs-you", mood: "waiting" },
  { label: "Pull request opens", past: "pull request opened", to: "in-review", mood: "idle" },
  { label: "Changes requested", past: "changes requested", to: "in-progress", mood: "working" },
  { label: "Pull request merges", past: "pull request merged", to: "staging", mood: "success" },
];

export function TasksSection() {
  const [at, setAt] = useState("planned");
  const [mood, setMood] = useState<AgentMood>("idle");
  const [last, setLast] = useState<string>();
  const reduced = useReducedMotion();
  const current = states.find((s) => s.id === at)!;

  const fire = (event: (typeof events)[number]) => {
    setAt(event.to);
    setMood(event.mood);
    setLast(event.past);
  };

  return (
    <Section
      id="tasks"
      head="stack"
      title="Git moves the cards"
      intro={
        <p>
          The workflow is yours: name the states, then choose where a task goes when an agent starts,
          a pull request opens or a branch merges. Set something off and watch KODA-41.
        </p>
      }
    >
      <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Events">
        {events.map((event) => (
          <button key={event.label} type="button" className="btn btn-sm btn-quiet" onClick={() => fire(event)}>
            {event.label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-sm btn-quiet"
          onClick={() => {
            setAt("done");
            setMood("success");
            setLast("moved by you");
          }}
        >
          You check staging
        </button>
      </div>

      <LayoutGroup id="board">
        <ol className="board">
          {states.map((state) => (
            <li key={state.id} className={cn("board-column", state.id === at && "board-column-on")}>
              <p className="board-state">
                <StateGlyph kind={state.kind} hue={state.hue} />
                {state.name}
              </p>
              <div className="board-slot">
                {state.id === at ? (
                  <motion.article
                    layoutId={reduced ? undefined : "koda-41"}
                    transition={{ type: "spring", stiffness: 220, damping: 26 }}
                    className="card"
                  >
                    <p className="font-mono text-xs text-fg-muted">KODA-41</p>
                    <p className="font-medium leading-snug">Pay button ignores first tap on Safari</p>
                    <p className="flex items-center justify-between">
                      <Mascot spec={agent("rune").spec} mood={mood} size={44} label="Rune" className="-mb-1 -ml-1" />
                      <GitPullRequest
                        className={cn("size-4", at === "in-review" ? "text-success" : at === "staging" || at === "done" ? "text-ai" : "text-fg-muted/40")}
                        aria-hidden
                      />
                    </p>
                  </motion.article>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </LayoutGroup>
      <p className="mt-5 min-h-[1.6em] text-[15px] text-fg-muted" role="status">
        {last ? (
          <>
            Moved to <span className="font-medium text-fg">{current.name}</span> · {last}
          </>
        ) : (
          "Waiting for something to happen."
        )}
      </p>
    </Section>
  );
}
