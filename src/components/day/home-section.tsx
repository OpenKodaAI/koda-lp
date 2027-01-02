"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutGroup, motion, useInView } from "framer-motion";
import { ArrowUp, ListPlus } from "lucide-react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { team, type TeamAgent } from "@/koda/team";
import { focusLater } from "@/lib/focus-later";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Desk } from "./desks";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds, useTeammate } from "./store";
import "./home.css";

export type Row = { mood: AgentMood; line: string };
type State = Record<string, Row>;

const start: State = Object.fromEntries(team.map((a) => [a.id, { mood: a.mood, line: a.line }]));

/** The state in words, as Home writes it under a face. Whoever is simply working or resting shows it themselves. */
const words: Record<AgentMood, [label: string, className: string, said: boolean]> = {
  waiting: ["Needs you", "text-warning", true],
  error: ["Failed", "text-danger", true],
  success: ["Done", "text-success", true],
  working: ["Working", "", false],
  thinking: ["Thinking", "", false],
  speaking: ["Replying", "", false],
  idle: ["Idle", "", false],
  sleeping: ["Sleeping", "", false],
};

/** Home's order: who needs you, then who failed; everyone else keeps their place. */
const rank = (mood: AgentMood) => (mood === "waiting" ? 0 : mood === "error" ? 1 : 2);

/** Work goes on while you read: what the busy ones do next, round and round. */
const busy: Record<string, Row[]> = {
  nova: [
    { mood: "working", line: "Splitting the launch work across the team" },
    { mood: "speaking", line: "Asking Echo whether Friday is free" },
    { mood: "working", line: "Giving KODA-41 to Rune" },
  ],
  rune: [
    { mood: "thinking", line: "Reading src/checkout/validators.ts" },
    { mood: "working", line: "Editing src/checkout/validators.ts" },
    { mood: "working", line: "Running pnpm test checkout" },
  ],
};

const QUESTION = "What is left before Friday?";

export function HomeSection() {
  const deeds = useDeeds();
  const teammate = useTeammate();
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const near = useInView(root, { margin: "-20% 0px -20% 0px" });
  const [answered, setAnswered] = useState<State>({});
  const [reactions, setReactions] = useState<Record<string, MascotReaction>>({});
  const [open, setOpen] = useState<string>("juno");
  const [asked, setAsked] = useState("");
  const [beat, setBeat] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!near || reduced) return;
    const timer = setInterval(() => setBeat((n) => n + 1), 3200);
    return () => clearInterval(timer);
  }, [near, reduced]);

  // Whoever you made later in the day is on the list when you come back.
  const everyone: TeamAgent[] = teammate
    ? [...team, { id: "yours", name: teammate.name, role: teammate.role || "New here", line: "First day. Waiting for something to do", mood: "idle", spec: teammate.spec }]
    : team;
  const now = (id: string): Row => {
    const turns = busy[id];
    return answered[id] ?? (turns ? turns[(beat + (id === "rune" ? 0 : 1) * (beat > 0 ? 1 : 0)) % turns.length]! : (start[id] ?? { mood: "idle", line: "First day. Waiting for something to do" }));
  };
  const order = [...everyone].sort((a, b) => rank(now(a.id).mood) - rank(now(b.id).mood));
  const current = everyone.find((a) => a.id === open) ?? everyone[0]!;

  const say = (id: string, row?: Row) => setAnswered(({ [id]: _, ...rest }) => (row ? { ...rest, [id]: row } : rest));
  const later = (ms: number, run: () => void) => void timers.current.push(setTimeout(run, ms));
  const nod = (id: string, kind: MascotReaction["kind"] = "nod") => setReactions((r) => ({ ...r, [id]: { kind, key: Date.now() } }));

  const approve = () => {
    nod("juno");
    say("juno", { mood: "working", line: "Merging PR #412" });
    did({ merged: true });
    later(1900, () => say("juno", { mood: "success", line: "Merged PR #412" }));
    focusLater(root.current, ".desk-says");
  };
  const retry = () => {
    nod("bolt");
    say("bolt", { mood: "working", line: "Running e2e/cart.spec again" });
    did({ retried: true });
    later(3200, () => say("bolt", { mood: "success", line: "e2e/cart.spec passed. It was flaky" }));
    focusLater(root.current, ".desk-says");
  };
  /** Nova walks the floor, and leaves the decision to you. */
  const script = async (act: Act) => {
    await act.press('[data-agent="pixel"]');
    await act.wait(700);
    await act.press('[data-hero="1"]');
    act.say("This one");
    await act.wait(1800);
    await act.press('[data-agent="echo"]');
    await act.wait(600);
    await act.press('[data-ask="friday"]');
    await act.wait(3600);
    await act.point("[data-ask-nova]");
    await act.type(QUESTION, setAsked);
    await act.press("[data-ask-nova]");
    await act.wait(2400);
    await act.press('[data-agent="juno"]');
    await act.wait(500);
    await act.point("[data-approve]");
    act.say("This one is yours");
    await act.wait(2600);
  };

  const peek = (
    <Desk
      key={current.id}
      agent={current}
      row={now(current.id)}
      reaction={reactions[current.id]}
      deeds={deeds}
      say={(row) => say(current.id, row)}
      later={later}
      nod={(kind) => nod(current.id, kind)}
      onApprove={approve}
      onRetry={retry}
    />
  );

  return (
    <Section
      id="home"
      title="Ten seconds, and you know who needs you"
    >
      <Show who="nova" doing="walking the floor" script={script} onTake={() => setAsked("")} perch className="mt-16">
        <div ref={root} className="floor">
          {/* One line to say anything, as on Koda's own Home. */}
          <button
            type="button"
            className="ask-line"
            data-ask-nova
            aria-label={`Ask Nova anything, for example: ${QUESTION}`}
            onClick={() => {
              setAsked(QUESTION);
              setOpen("nova");
              nod("nova");
            }}
          >
            <Mascot spec={team[0]!.spec} mood={asked ? "speaking" : "idle"} size={46} extras={false} />
            <span data-typed={Boolean(asked)}>{asked || "Ask Nova anything"}</span>
            {asked ? <ArrowUp className="ask-send" strokeWidth={2} aria-hidden /> : <ListPlus className="size-5 text-fg-muted" strokeWidth={1.6} aria-hidden />}
          </button>

          <LayoutGroup>
            <ul className="portraits">
              {order.map((agent) => {
                const row = now(agent.id);
                const [label, tone, said] = words[row.mood];
                return (
                  <motion.li key={agent.id} layout={reduced ? false : "position"} transition={{ type: "spring", stiffness: 260, damping: 30 }} className="portrait">
                    <button
                      type="button"
                      data-agent={agent.id}
                      aria-pressed={agent.id === open}
                      aria-label={`${agent.name}, ${label}. ${agent.role}`}
                      onClick={() => {
                        setOpen(agent.id);
                        if (agent.id !== open) nod(agent.id, "curious");
                      }}
                    >
                      <Mascot spec={agent.spec} mood={row.mood} size={104} reaction={reactions[agent.id]} />
                      <span>{agent.name}</span>
                      <span className={tone}>{said ? label : ""}</span>
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          </LayoutGroup>

          {peek}
        </div>
      </Show>
    </Section>
  );
}
