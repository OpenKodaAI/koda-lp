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
import { Section } from "./section";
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

const named = (id: string) => states.find((s) => s.id === id)!.name;

export function TasksSection() {
  const [rules, setRules] = useState<Record<string, string>>(() => Object.fromEntries(triggers.map((t) => [t.id, t.to])));
  const [edited, setEdited] = useState("merged");
  const at = useDeeds().task;
  // On a touch screen: tap the card to pick it up, then tap where it goes.
  const [held, setHeld] = useState(false);
  const [mood, setMood] = useState<AgentMood>("idle");
  const [last, setLast] = useState<{ why: string; from: string }>();
  const [over, setOver] = useState<string>();
  const [mouse, setMouse] = useState(false);
  const columns = useRef(new Map<string, HTMLElement>());
  const board = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  // Dragging is for a mouse; on a touch screen it would fight with scrolling.
  useEffect(() => setMouse(window.matchMedia("(pointer: fine)").matches), []);

  const move = (to: string, why: string, next: AgentMood) => {
    if (to !== at) setLast({ why, from: at });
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
    if (to) move(to, "moved by you", to === "done" ? "success" : "idle");
  };

  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step || !event.altKey) return;
    event.preventDefault();
    const next = states[states.findIndex((s) => s.id === at) + step];
    if (!next) return;
    move(next.id, "moved by you", next.id === "done" ? "success" : "idle");
    focusLater(board.current, ".card");
  };

  return (
    <Section
      id="tasks"
      head="stack"
      title="Git moves the cards"
      intro={
        <p>
          Each state lists the events that lead to it. Press one and the card goes there by itself, or
          move it with your own hands. Then change a rule: the workflow is yours.
        </p>
      }
    >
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
                <button type="button" className="board-here" onClick={() => move(state.id, "moved by you", state.id === "done" ? "success" : "idle")}>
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
                      onClick={() => move(state.id, t.when, t.mood)}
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
            </li>
          ))}
        </ol>
      </LayoutGroup>

      <div className="board-foot">
        <p className="min-h-[1.6em] text-[15px] text-fg-muted" role="status">
          {last ? (
            <>
              Moved to <span className="font-medium text-fg">{named(at)}</span> · {last.why}{" "}
              <button
                type="button"
                className="link ml-2 inline-flex items-center gap-1"
                onClick={() => {
                  did({ task: last.from });
                  setMood("idle");
                  setLast(undefined);
                }}
              >
                <Undo2 className="size-3.5" aria-hidden />
                Undo
              </button>
            </>
          ) : (
            "Waiting for something to happen."
          )}
        </p>
        <p className="rule">
          <label htmlFor="rule-when">When</label>
          <Choice id="rule-when" value={edited} onChange={setEdited} options={triggers.map((t) => [t.id, t.when])} />
          <label htmlFor="rule-to">move the task to</label>
          <Choice id="rule-to" value={rules[edited]!} onChange={(to) => setRules((r) => ({ ...r, [edited]: to }))} options={states.map((s) => [s.id, s.name])} />
        </p>
      </div>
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
