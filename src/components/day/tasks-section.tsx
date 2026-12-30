"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { LayoutGroup, motion, type PanInfo } from "framer-motion";
import { ChevronDown, GitPullRequest, Undo2, Zap } from "lucide-react";
import { StateGlyph, type StateKind } from "@/components/state-glyph";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { focusLater } from "@/lib/focus-later";
import { formatClock } from "./schedule";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds } from "./store";
import "./tasks.css";

interface WorkflowState {
  id: string;
  name: string;
  kind: StateKind;
  hue?: number;
}

/** The sample team's workflow, in board order. "Staging" is a state the team added. */
const states: WorkflowState[] = [
  { id: "needs-you", name: "Needs you", kind: "needs-you", hue: 75 },
  { id: "planned", name: "Planned", kind: "planned" },
  { id: "in-progress", name: "In progress", kind: "in-progress", hue: 85 },
  { id: "in-review", name: "In review", kind: "in-review", hue: 245 },
  { id: "staging", name: "Staging", kind: "in-review", hue: 300 },
  { id: "done", name: "Done", kind: "done", hue: 155 },
];

interface Trigger {
  id: string;
  /** The button on the board. */
  label: string;
  /** After "When". */
  when: string;
  to: string;
  mood: AgentMood;
}

/** Events and where the sample workspace's rules send a task. */
const triggers: Trigger[] = [
  { id: "start", label: "Rune starts", when: "the agent starts working", to: "in-progress", mood: "working" },
  { id: "asks", label: "Rune asks", when: "the agent needs an answer", to: "needs-you", mood: "waiting" },
  { id: "fails", label: "A run fails", when: "a run fails", to: "needs-you", mood: "error" },
  { id: "opened", label: "PR opens", when: "a pull request opens", to: "in-review", mood: "idle" },
  { id: "changes", label: "Changes asked", when: "changes are requested", to: "in-progress", mood: "working" },
  { id: "merged", label: "PR merges", when: "a pull request merges", to: "staging", mood: "success" },
];

/** What else is on the team's board this week. */
const others: Record<string, [title: string, who: string]> = {
  "needs-you": ["Approve the EU promo banner copy", "pixel"],
  planned: ["Tax rules for Portugal and Spain", "echo"],
  "in-progress": ["Mock the address API in e2e", "bolt"],
  "in-review": ["Show annual savings on the plan picker", "rune"],
  staging: ["Retry button for declined cards", "rune"],
  done: ["Dark theme for receipt emails", "pixel"],
};

/** How each event reads in the log. */
const told: Record<string, string> = {
  start: "Rune started on KODA-41",
  asks: "Rune has a question for you",
  fails: "A run failed on the branch",
  opened: "Rune opened pull request #423",
  changes: "Juno asked for changes on #423",
  merged: "#423 merged into main",
};

interface Entry {
  key: number;
  at: string;
  text: string;
  to: string;
}

const named = (id: string) => states.find((s) => s.id === id)!.name;

export function TasksSection() {
  const [rules, setRules] = useState<Record<string, string>>(() => Object.fromEntries(triggers.map((t) => [t.id, t.to])));
  const [edited, setEdited] = useState("merged");
  const kept = useDeeds().task;
  // While Git shows the way, the card's real place waits.
  const [away, setAway] = useState<string>();
  const at = away ?? kept;
  const [log, setLog] = useState<Entry[]>([]);
  const [lit, setLit] = useState<string>();
  // On a touch screen: tap the card to pick it up, then tap where it goes.
  const [held, setHeld] = useState(false);
  const [mood, setMood] = useState<AgentMood>("idle");
  const [last, setLast] = useState<{ from: string }>();
  const [over, setOver] = useState<string>();
  const [mouse, setMouse] = useState(false);
  const columns = useRef(new Map<string, HTMLElement>());
  const board = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  // Dragging is for a mouse; on a touch screen it would fight with scrolling.
  useEffect(() => setMouse(window.matchMedia("(pointer: fine)").matches), []);

  const write = (text: string, to: string) =>
    setLog((list) => [{ key: (list[0]?.key ?? 0) + 1, at: formatClock(14 * 60 + 2 + (list[0]?.key ?? 0) * 13), text, to }, ...list].slice(0, 4));

  const move = (to: string, text: string, next: AgentMood) => {
    if (to !== at) setLast({ from: at });
    write(text, to);
    did({ task: to });
    setHeld(false);
    setMood(next);
  };

  const columnAt = (x: number) =>
    [...columns.current].find(([, node]) => {
      const box = node.getBoundingClientRect();
      return x >= box.left && x < box.right;
    })?.[0];

  const onDrop = (_: unknown, info: PanInfo) => {
    setOver(undefined);
    const to = columnAt(info.point.x - window.scrollX);
    if (to) move(to, "You moved KODA-41", to === "done" ? "success" : "idle");
  };

  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step || !event.altKey) return;
    event.preventDefault();
    const next = states[states.findIndex((s) => s.id === at) + step];
    if (!next) return;
    move(next.id, "You moved KODA-41", next.id === "done" ? "success" : "idle");
    focusLater(board.current, ".card");
  };

  /** An afternoon of Git, without anyone touching the board. */
  const script = async (act: Act) => {
    setAway("planned");
    setLog([]);
    setMood("idle");
    for (const id of ["start", "opened", "changes", "opened", "merged"]) {
      await act.wait(1500);
      const event = triggers.find((t) => t.id === id)!;
      setLit(id);
      await act.wait(420);
      write(told[id]!, rules[id]!);
      setAway(rules[id]!);
      setMood(event.mood);
      await act.wait(500);
      setLit(undefined);
    }
    await act.wait(1600);
    await act.point(".card");
    act.say("Now you. Drag it");
    await act.wait(2400);
  };
  const onTake = () => {
    setLit(undefined);
    // The card stays where Git left it, and is yours from there.
    if (away) did({ task: away });
    setAway(undefined);
  };

  return (
    <Section
      id="tasks"
      head="stack"
      title="Git moves the cards"
      intro={
        <p>
          Start work, open a pull request, merge it: the card follows by itself. Press an event to see where
          it leads, move the card with your own hands, or change a rule. The workflow is yours.
        </p>
      }
    >
      <Show who="bolt" doing="watching Git" script={script} onTake={onTake}>
      <LayoutGroup id="board">
        <ol ref={board} className="board">
          {states.map((state) => (
            <li
              key={state.id}
              ref={(node) => {
                if (node) columns.current.set(state.id, node);
              }}
              className="board-column"
              data-on={state.id === at}
              data-over={state.id === over}
            >
              <p className="board-state">
                <StateGlyph kind={state.kind} hue={state.hue} />
                {state.name}
              </p>
              {held && state.id !== at ? (
                <button type="button" className="board-here" onClick={() => move(state.id, "You moved KODA-41", state.id === "done" ? "success" : "idle")}>
                  <span className="sr-only">Put it in {state.name}</span>
                </button>
              ) : null}
              <div className="board-triggers">
                {triggers
                  .filter((t) => rules[t.id] === state.id)
                  .map((t) => (
                    <motion.button
                      key={t.id}
                      layoutId={reduced ? undefined : `trigger-${t.id}`}
                      transition={{ type: "spring", stiffness: 320, damping: 30 }}
                      type="button"
                      className="trigger"
                      onClick={() => move(state.id, told[t.id]!, t.mood)}
                      data-lit={lit === t.id || undefined}
                    >
                      <Zap className="size-3.5" strokeWidth={1.75} aria-hidden />
                      {t.label}
                    </motion.button>
                  ))}
                {state.id === "done" && !triggers.some((t) => rules[t.id] === "done") ? <span className="board-hint">Yours to drop</span> : null}
              </div>
              <div className="board-slot">
                {state.id === at ? (
                  <motion.article
                    layoutId={reduced ? undefined : "koda-41"}
                    transition={{ type: "spring", stiffness: 220, damping: 26 }}
                    drag={mouse}
                    dragSnapToOrigin
                    dragMomentum={false}
                    whileDrag={{ rotate: 2, scale: 1.03, zIndex: 5 }}
                    onDrag={(_, info) => setOver(columnAt(info.point.x - window.scrollX))}
                    onDragEnd={onDrop}
                    tabIndex={0}
                    onClick={() => !mouse && setHeld((h) => !h)}
                    data-held={held}
                    onKeyDown={onKey}
                    aria-label={`KODA-41, Pay button ignores first tap on Safari. ${state.name}. Alt and an arrow move it.`}
                    className={cn("card", mouse && "card-drag")}
                  >
                    <p className="font-mono text-xs text-fg-muted">KODA-41</p>
                    <p className="font-medium leading-snug">Pay button ignores first tap on Safari</p>
                    <p className="flex items-center justify-between">
                      <Mascot spec={agent("rune").spec} mood={mood} size={44} className="-mb-1 -ml-1" />
                      <GitPullRequest
                        className={cn("size-4", at === "in-review" ? "text-success" : at === "staging" || at === "done" ? "text-ai" : "opacity-25")}
                        aria-hidden
                      />
                    </p>
                    <span className="card-hint" aria-hidden>
                      {mouse ? (
                        <>
                          <kbd className="kbd">Alt</kbd> <kbd className="kbd">←</kbd> <kbd className="kbd">→</kbd>
                        </>
                      ) : held ? (
                        "Now tap a column"
                      ) : (
                        "Tap to pick it up"
                      )}
                    </span>
                  </motion.article>
                ) : null}
              </div>
              <p className="other">
                <Mascot spec={agent(others[state.id]![1]).spec} size={24} animated={false} />
                {others[state.id]![0]}
              </p>
            </li>
          ))}
        </ol>
      </LayoutGroup>

      <div className="board-foot">
        <div className="feed" role="status">
          {log.length ? (
            <ol>
              {log.map((entry, i) => (
                <motion.li
                  key={entry.key}
                  layout={reduced ? false : "position"}
                  initial={reduced ? false : { opacity: 0, x: -10 }}
                  animate={{ opacity: 1 - i * 0.24, x: 0 }}
                  transition={{ duration: 0.24 }}
                >
                  <time>{entry.at}</time>
                  {entry.text}
                  <span className="text-fg-muted"> → {named(entry.to)}</span>
                  {i === 0 && last && !away ? (
                    <button
                      type="button"
                      className="link ml-3 inline-flex items-center gap-1"
                      onClick={() => {
                        did({ task: last.from });
                        setMood("idle");
                        setLast(undefined);
                        setLog((list) => list.slice(1));
                      }}
                    >
                      <Undo2 className="size-3.5" aria-hidden />
                      Undo
                    </button>
                  ) : null}
                </motion.li>
              ))}
            </ol>
          ) : (
            <p className="text-fg-muted">Nothing has happened yet this afternoon.</p>
          )}
        </div>
        <p className="rule">
          <label htmlFor="rule-when">When</label>
          <Choice id="rule-when" value={edited} onChange={setEdited} options={triggers.map((t) => [t.id, t.when])} />
          <label htmlFor="rule-to">move the task to</label>
          <Choice id="rule-to" value={rules[edited]!} onChange={(to) => setRules((r) => ({ ...r, [edited]: to }))} options={states.map((s) => [s.id, s.name])} />
        </p>
      </div>
      </Show>
    </Section>
  );
}

function Choice({ id, value, onChange, options }: { id: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return (
    <span className="choice">
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown className="size-4" strokeWidth={1.75} aria-hidden />
    </span>
  );
}
