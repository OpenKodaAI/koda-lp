"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { focusLater } from "@/lib/focus-later";
import { Section } from "./section";
import { did, useDeeds, useTeammate } from "./store";

type Row = { mood: AgentMood; line: string };
type State = Record<string, Row>;

const start: State = Object.fromEntries(team.map((a) => [a.id, { mood: a.mood, line: a.line }]));

/** The state in words, as Home writes it, with the token that colours it. */
const words: Record<AgentMood, [label: string, className: string]> = {
  waiting: ["Needs you", "text-warning font-medium"],
  error: ["Failed", "text-danger font-medium"],
  success: ["Done", "text-success"],
  working: ["Working", "text-fg-secondary"],
  thinking: ["Thinking", "text-fg-secondary"],
  speaking: ["Replying", "text-fg-secondary"],
  idle: ["Idle", "text-fg-muted"],
  sleeping: ["Sleeping", "text-fg-muted"],
};

/** Home's order: who needs you, then who failed; everyone else keeps their place. */
const rank = (mood: AgentMood) => (mood === "waiting" ? 0 : mood === "error" ? 1 : 2);

/** What each agent does once you deal with it. */
const answers: Record<string, { action: string; now: Row; then: Row; after: number }> = {
  juno: {
    action: "Approve #412",
    now: { mood: "working", line: "Merging PR #412" },
    then: { mood: "success", line: "Merged PR #412" },
    after: 2600,
  },
  bolt: {
    action: "Retry the run",
    now: { mood: "working", line: "Running e2e/cart.spec again" },
    then: { mood: "success", line: "e2e/cart.spec passed. It was flaky" },
    after: 3400,
  },
};

export function HomeSection() {
  const [answered, setAnswered] = useState<State>({});
  const deeds = useDeeds();
  const teammate = useTeammate();
  const root = useRef<HTMLDivElement>(null);
  const [reactions, setReactions] = useState<Record<string, MascotReaction>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reduced = useReducedMotion();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Whoever you made later in the day is on the list when you come back.
  const everyone: TeamAgent[] = teammate
    ? [...team, { id: "yours", name: teammate.name, role: teammate.role || "New here", line: "First day. Waiting for something to do", mood: "idle", spec: teammate.spec }]
    : team;
  const state: State = {
    ...start,
    yours: { mood: "idle", line: "First day. Waiting for something to do" },
    ...answered,
  };
  const order = [...everyone].sort((a, b) => rank(state[a.id]!.mood) - rank(state[b.id]!.mood));
  const count = (...moods: AgentMood[]) => everyone.filter((a) => moods.includes(state[a.id]!.mood)).length;
  const needs = count("waiting");
  const failed = count("error");
  const touched = deeds.merged || deeds.retried;

  const answer = (id: string) => {
    const plan = answers[id];
    if (!plan) return;
    setReactions((r) => ({ ...r, [id]: { kind: "nod", key: Date.now() } }));
    setAnswered((s) => ({ ...s, [id]: plan.now }));
    did(id === "juno" ? { merged: true } : { retried: true });
    timers.current.push(setTimeout(() => setAnswered((s) => ({ ...s, [id]: plan.then })), plan.after));
    focusLater(root.current, ".team-action button", "[data-reset]");
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAnswered({});
    did({ merged: false, retried: false });
    focusLater(root.current, ".team-action button");
  };

  return (
    <Section
      id="home"
      title="Ten seconds, and you know who needs you"
      intro={
        <p>
          Home sorts the team by who is waiting. The faces are live, so you read the room before you
          read a word: a shake means a run failed, wide eyes and a badge mean it is your turn, flat
          eyes mean asleep.
        </p>
      }
    >
      <div ref={root}>
      <div className="mt-12 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-[15px] text-fg-muted" aria-live="polite">
        <p>
          <span className={cn(needs > 0 && "font-medium text-warning")}>
            {needs ? `${needs} needs you` : "Nobody needs you"}
          </span>
          {failed ? ` · ${failed} failed` : ""}
          {` · ${count("working", "thinking", "speaking")} working`}
        </p>
        <button type="button" data-reset onClick={reset} className={cn("link", !touched && "invisible")}>
          Start the morning again
        </button>
      </div>
      <LayoutGroup>
        <ul className="mt-3 border-t border-line-strong">
          {order.map((agent) => {
            const row = state[agent.id]!;
            const [label, tone] = words[row.mood];
            const waiting = row.mood === "waiting" || row.mood === "error";
            return (
              <motion.li
                key={agent.id}
                layout={reduced ? false : "position"}
                transition={{ type: "spring", stiffness: 260, damping: 30 }}
                className="team-row"
              >
                <Mascot spec={agent.spec} mood={row.mood} size={72} reaction={reactions[agent.id]} className="-my-2" />
                <p className="team-name">
                  <strong className="font-semibold">{agent.name}</strong>{" "}
                  <span className="text-fg-muted">{agent.role}</span>
                </p>
                <p className={cn("team-line", waiting ? "text-fg" : "text-fg-secondary")}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={row.line}
                      className="block"
                      initial={reduced ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.16 }}
                    >
                      {row.line}
                    </motion.span>
                  </AnimatePresence>
                </p>
                <p className={cn("team-state", tone)}>{label}</p>
                <p className="team-action">
                  {waiting ? (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => answer(agent.id)}>
                      {answers[agent.id]?.action}
                    </button>
                  ) : null}
                </p>
              </motion.li>
            );
          })}
        </ul>
      </LayoutGroup>
      </div>
    </Section>
  );
}
