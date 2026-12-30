"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, LayoutGroup, motion, useInView } from "framer-motion";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { focusLater } from "@/lib/focus-later";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useWide } from "@/lib/use-wide";
import { Desk } from "./desks";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds, useTeammate } from "./store";
import "./home.css";

export type Row = { mood: AgentMood; line: string };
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

const groups: { id: string; label: (n: number) => string; moods: AgentMood[]; tone?: string }[] = [
  { id: "needs", label: (n) => (n ? `${n} needs you` : "Nobody needs you"), moods: ["waiting"], tone: "var(--warning)" },
  { id: "failed", label: (n) => `${n} failed`, moods: ["error"], tone: "var(--danger)" },
  { id: "busy", label: (n) => `${n} working`, moods: ["working", "thinking", "speaking"] },
  { id: "quiet", label: (n) => `${n} resting`, moods: ["idle", "success", "sleeping"] },
];

export function HomeSection() {
  const deeds = useDeeds();
  const teammate = useTeammate();
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const wide = useWide();
  const near = useInView(root, { margin: "-20% 0px -20% 0px" });
  const [answered, setAnswered] = useState<State>({});
  const [reactions, setReactions] = useState<Record<string, MascotReaction>>({});
  const [open, setOpen] = useState<string>("juno");
  const [only, setOnly] = useState<string>();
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
  const count = (moods: AgentMood[]) => everyone.filter((a) => moods.includes(now(a.id).mood)).length;
  const chosen = groups.find((g) => g.id === only);
  const current = everyone.find((a) => a.id === open) ?? everyone[0]!;

  const say = (id: string, row?: Row) => setAnswered(({ [id]: _, ...rest }) => (row ? { ...rest, [id]: row } : rest));
  const later = (ms: number, run: () => void) => void timers.current.push(setTimeout(run, ms));
  const nod = (id: string, kind: MascotReaction["kind"] = "nod") => setReactions((r) => ({ ...r, [id]: { kind, key: Date.now() } }));

  const approve = () => {
    nod("juno");
    say("juno", { mood: "working", line: "Merging PR #412" });
    did({ merged: true });
    later(1900, () => say("juno", { mood: "success", line: "Merged PR #412" }));
    focusLater(root.current, ".peek");
  };
  const retry = () => {
    nod("bolt");
    say("bolt", { mood: "working", line: "Running e2e/cart.spec again" });
    did({ retried: true });
    later(3200, () => say("bolt", { mood: "success", line: "e2e/cart.spec passed. It was flaky" }));
    focusLater(root.current, ".peek");
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAnswered({});
    setOpen("juno");
    did({ merged: false, retried: false });
    focusLater(root.current, '[data-agent="juno"]');
  };

  /** Nova walks the floor, and leaves the decision to you. */
  const script = async (act: Act) => {
    await act.press('[data-agent="pixel"]');
    await act.wait(700);
    await act.press('[data-hero="2"]');
    act.say("Pixel likes this one");
    await act.wait(1800);
    await act.press('[data-agent="echo"]');
    await act.wait(600);
    await act.press('[data-ask="friday"]');
    await act.wait(3600);
    await act.press('[data-agent="rune"]');
    await act.wait(2600);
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
      intro={
        <p>
          Home sorts the team by who is waiting. Read the faces first: a shake means a run failed, wide
          eyes and a badge mean it is your turn. Then pick someone and see what is on their desk.
        </p>
      }
    >
      <Show who="nova" doing="walking the floor" script={wide ? script : undefined} className="mt-14">
        <div ref={root} className="floor">
          <div>
            <div className="floor-groups">
              {groups.map((group) => {
                const n = count(group.moods);
                return n || group.id === "needs" ? (
                  <button
                    key={group.id}
                    type="button"
                    className="floor-group"
                    style={n && group.tone ? ({ "--group": group.tone } as CSSProperties) : undefined}
                    aria-pressed={only === group.id}
                    disabled={!n}
                    onClick={() => {
                      setOnly(only === group.id ? undefined : group.id);
                      const first = order.find((a) => group.moods.includes(now(a.id).mood));
                      if (first && wide) setOpen(first.id);
                    }}
                  >
                    {group.label(n)}
                  </button>
                ) : null;
              })}
            </div>
            <LayoutGroup>
              <ul>
                {order.map((agent) => {
                  const row = now(agent.id);
                  const [label, tone] = words[row.mood];
                  const on = agent.id === open;
                  return (
                    <motion.li
                      key={agent.id}
                      layout={reduced ? false : "position"}
                      transition={{ type: "spring", stiffness: 260, damping: 30 }}
                      className="seat"
                      data-on={on}
                      data-dim={chosen ? !chosen.moods.includes(row.mood) : undefined}
                    >
                      <button
                        type="button"
                        data-agent={agent.id}
                        aria-expanded={on}
                        onClick={() => {
                          setOpen(on && !wide ? "" : agent.id);
                          if (!on) nod(agent.id, "curious");
                        }}
                      >
                        <Mascot spec={agent.spec} mood={row.mood} size={60} reaction={reactions[agent.id]} className="-my-1.5" />
                        <span className="min-w-0">
                          <span className="block truncate">
                            <strong className="font-semibold">{agent.name}</strong> <span className="text-fg-muted">{agent.role}</span>
                          </span>
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={row.line}
                              className="seat-line block truncate text-[14px] text-fg-secondary"
                              initial={reduced ? false : { opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={reduced ? undefined : { opacity: 0 }}
                              transition={{ duration: 0.16 }}
                            >
                              {row.line}
                            </motion.span>
                          </AnimatePresence>
                        </span>
                        <span className={cn("text-[14px]", tone)}>{label}</span>
                      </button>
                      {on && !wide ? peek : null}
                    </motion.li>
                  );
                })}
              </ul>
            </LayoutGroup>
          </div>
          {wide ? <div className="floor-desk">{peek}</div> : null}
        </div>
        <p className="mt-5 min-h-[1.6em] text-[15px]">
          <button type="button" data-reset onClick={reset} className={cn("link", !(deeds.merged || deeds.retried) && "invisible")}>
            Start the morning again
          </button>
        </p>
      </Show>
    </Section>
  );
}
