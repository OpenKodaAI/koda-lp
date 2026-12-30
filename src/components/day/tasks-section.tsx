"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { StateGlyph, type StateKind } from "@/components/state-glyph";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { Thing } from "@/koda/plush/thing";
import { agent } from "@/koda/team";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useWide } from "@/lib/use-wide";
import { focusLater } from "@/lib/focus-later";
import { route, tallMap, wideMap, type Stop } from "./rails";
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

const order = states.map((s) => s.id);
/** Left to right on the map, for the keyboard. */
const line = ["planned", "in-progress", "needs-you", "in-review", "staging", "done"];

export function TasksSection() {
  const wide = useWide();
  const map = wide ? wideMap : tallMap;
  const lines = [...map.ends.map((d) => ({ d, line: "main" as const })), ...map.tracks];
  const reduced = useReducedMotion();
  const [rules, setRules] = useState<Record<string, string>>(() => Object.fromEntries(triggers.map((t) => [t.id, t.to])));
  const [edited, setEdited] = useState("merged");
  const kept = useDeeds().task;
  // While Git shows the way, the task's real place waits.
  const [away, setAway] = useState<string>();
  const at = away ?? kept;
  const [log, setLog] = useState<Entry[]>([]);
  const [lit, setLit] = useState<string>();
  const [mood, setMood] = useState<AgentMood>("idle");
  const [last, setLast] = useState<string>();
  const [near, setNear] = useState<string>();
  const scene = useRef<HTMLDivElement>(null);
  const cart = useRef<HTMLDivElement>(null);
  const x = useMotionValue(map.stops[at]!.x);
  const y = useMotionValue(map.stops[at]!.y);
  const shown = useRef({ at, map });
  const holding = useRef(false);

  // The cart follows the state, along the tracks.
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = { at, map };
    const stop = map.stops[at]!;
    if (from.map !== map || reduced) {
      x.set(stop.x);
      y.set(stop.y);
      return;
    }
    if (from.at === at) return;
    const start = map.stops[from.at]!;
    const off = Math.hypot(x.get() - start.x, y.get() - start.y) > 24;
    if (off) {
      // It was let go somewhere on the way: roll into the station.
      const a = animate(x, stop.x, { type: "spring", stiffness: 160, damping: 20 });
      const b = animate(y, stop.y, { type: "spring", stiffness: 160, damping: 20 });
      return () => (a.stop(), b.stop());
    }
    const legs = route(map, from.at, at).map(({ d, back }) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      return { path, back, length: path.getTotalLength() };
    });
    const total = legs.reduce((sum, leg) => sum + leg.length, 0);
    const ride = animate(0, total, {
      duration: Math.min(2, 0.5 + total / 640),
      ease: [0.45, 0.05, 0.25, 1],
      onUpdate: (done) => {
        let left = done;
        for (const leg of legs) {
          if (left <= leg.length || leg === legs.at(-1)) {
            const p = leg.path.getPointAtLength(leg.back ? leg.length - left : left);
            x.set(p.x);
            y.set(p.y);
            return;
          }
          left -= leg.length;
        }
      },
    });
    return () => ride.stop();
  }, [at, map, reduced, x, y]);

  /** Points along every track: a hand on the cart can only pull it where the rails go. */
  const [rails, setRails] = useState<Stop[]>([]);
  useEffect(() => {
    setRails(
      map.tracks.flatMap(({ d }) => {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        const length = path.getTotalLength();
        return Array.from({ length: Math.ceil(length / 7) }, (_, i) => path.getPointAtLength(i * 7));
      }),
    );
  }, [map]);
  const closest = <T extends Stop>(list: T[], px: number, py: number) =>
    list.reduce((best, p) => (Math.hypot(p.x - px, p.y - py) < Math.hypot(best.x - px, best.y - py) ? p : best), list[0]!);
  const stops = useMemo(() => Object.entries(map.stops).map(([id, stop]) => ({ id, ...stop })), [map]);

  const write = (text: string, to: string) =>
    setLog((list) => [{ key: (list[0]?.key ?? 0) + 1, at: formatClock(14 * 60 + 2 + (list[0]?.key ?? 0) * 13), text, to }, ...list].slice(0, 3));

  const move = (to: string, text: string, next: AgentMood) => {
    if (to === at) return;
    setLast(at);
    write(text, to);
    did({ task: to });
    setMood(next);
  };
  const send = (to: string) => move(to, "You moved KODA-41", to === "done" ? "success" : "idle");

  const pull = useCallback(
    (event: PointerEvent) => {
      if (!holding.current || !scene.current || !rails.length) return;
      const box = scene.current.getBoundingClientRect();
      const k = map.box[0] / box.width;
      const p = closest(rails, (event.clientX - box.left) * k, (event.clientY - box.top) * k + 24);
      x.set(p.x);
      y.set(p.y);
      setNear(closest(stops, p.x, p.y).id);
    },
    [map, rails, stops, x, y],
  );
  const letGo = () => {
    if (!holding.current) return;
    holding.current = false;
    const to = near;
    setNear(undefined);
    if (to && to !== at) send(to);
    else {
      const stop = map.stops[at]!;
      animate(x, stop.x, { type: "spring", stiffness: 200, damping: 22 });
      animate(y, stop.y, { type: "spring", stiffness: 200, damping: 22 });
    }
  };

  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    const next = step ? line[line.indexOf(at) + step] : undefined;
    if (!step) return;
    event.preventDefault();
    if (next) send(next);
  };

  /** An afternoon of Git, without anyone touching the map. */
  const script = async (act: Act) => {
    setAway("planned");
    setLog([]);
    setMood("idle");
    for (const id of ["start", "opened", "changes", "opened", "merged"]) {
      await act.wait(1300);
      const event = triggers.find((t) => t.id === id)!;
      setLit(id);
      await act.wait(460);
      write(told[id]!, rules[id]!);
      setAway(rules[id]!);
      setMood(event.mood);
      await act.wait(900);
      setLit(undefined);
    }
    await act.wait(1500);
    await act.point(".cart");
    act.say("Now you. Pull it");
    await act.wait(2400);
  };
  const onTake = () => {
    setLit(undefined);
    // The task stays where Git left it, and is yours from there.
    if (away) did({ task: away });
    setAway(undefined);
  };
  const place = (stop: Stop) => ({ left: `${(stop.x / map.box[0]) * 100}%`, top: `${(stop.y / map.box[1]) * 100}%` });

  return (
    <Section id="tasks" title="Git moves the work">
      <Show who="bolt" doing="watching Git" script={script} onTake={onTake} perch className="mt-14 max-sm:mt-20">
        <div ref={scene} className="railway" style={{ aspectRatio: `${map.box[0]} / ${map.box[1]}` }}>
          <svg viewBox={`0 0 ${map.box[0]} ${map.box[1]}`} aria-hidden>
            {/* All sleepers lie under all rails, so where two lines meet the wood is not darker. */}
            <g className="sleepers">
              {lines.map((track) => (
                <path key={track.d} d={track.d} />
              ))}
            </g>
            {lines.map((track) => (
              <path key={track.d} className="rail" data-line={track.line} d={track.d} />
            ))}
          </svg>

          {states.map((state) => (
            <div key={state.id} className="station" data-id={state.id} data-on={state.id === at} data-near={state.id === near || undefined} style={place(map.stops[state.id]!)}>
              <span className="station-mark">
                <StateGlyph kind={state.kind} hue={state.hue} />
              </span>
              <div className="station-words">
                <button type="button" className="station-name" onClick={() => send(state.id)} aria-label={`Send KODA-41 to ${state.name}`} aria-current={state.id === at || undefined}>
                  {state.name}
                </button>
                <span className="signals">
                  {triggers
                    .filter((t) => rules[t.id] === state.id)
                    .map((t) => (
                      <button key={t.id} type="button" className="signal" data-lit={lit === t.id || undefined} onClick={() => move(state.id, told[t.id]!, t.mood)}>
                        <i aria-hidden />
                        {t.label}
                      </button>
                    ))}
                </span>
              </div>
            </div>
          ))}

          <CartPlace x={x} y={y} box={map.box}>
            <div
              ref={cart}
              className="cart"
              role="slider"
              tabIndex={0}
              aria-label="KODA-41, Pay button ignores first tap on Safari"
              aria-valuemin={1}
              aria-valuemax={line.length}
              aria-valuenow={line.indexOf(at) + 1}
              aria-valuetext={named(at)}
              onKeyDown={onKey}
              onPointerDown={(event) => {
                if (event.button) return;
                holding.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={pull}
              onPointerUp={letGo}
              onPointerCancel={letGo}
            >
              <Mascot spec={agent("rune").spec} mood={mood} size={wide ? 104 : 76} />
              <Thing name="cart" width={wide ? 112 : 78} className="cart-body" />
              <span className="cart-plate">KODA-41</span>
            </div>
          </CartPlace>
        </div>

        <div className="railway-foot">
          <div className="feed" role="status">
            {log.length ? (
              <ol>
                {log.map((entry, i) => (
                  <motion.li key={entry.key} layout={reduced ? false : "position"} initial={reduced ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1 - i * 0.28, x: 0 }} transition={{ duration: 0.24 }}>
                    <time>{entry.at}</time>
                    {entry.text}
                    {i === 0 && last && !away ? (
                      <button
                        type="button"
                        className="link ml-3"
                        onClick={() => {
                          did({ task: last });
                          setMood("idle");
                          setLast(undefined);
                          setLog((list) => list.slice(1));
                          focusLater(scene.current, ".cart");
                        }}
                      >
                        Undo
                      </button>
                    ) : null}
                  </motion.li>
                ))}
              </ol>
            ) : null}
          </div>
          <p className="rule">
            <label htmlFor="rule-when">When</label>
            <Choice id="rule-when" value={edited} onChange={setEdited} options={triggers.map((t) => [t.id, t.when])} />
            <label htmlFor="rule-to">go to</label>
            <Choice id="rule-to" value={rules[edited]!} onChange={(to) => setRules((r) => ({ ...r, [edited]: to }))} options={order.map((id) => [id, named(id)])} />
          </p>
        </div>
      </Show>
    </Section>
  );
}

/** Keeps the cart on its point of the map at any width. */
function CartPlace({ x, y, box, children }: { x: ReturnType<typeof useMotionValue<number>>; y: ReturnType<typeof useMotionValue<number>>; box: readonly [number, number]; children: React.ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const put = () => {
      if (!node.current) return;
      node.current.style.left = `${(x.get() / box[0]) * 100}%`;
      node.current.style.top = `${(y.get() / box[1]) * 100}%`;
    };
    put();
    const stopX = x.on("change", put);
    const stopY = y.on("change", put);
    return () => (stopX(), stopY());
  }, [x, y, box]);
  return (
    <div ref={node} className="cart-place" style={{ left: `${(x.get() / box[0]) * 100}%`, top: `${(y.get() / box[1]) * 100}%` }}>
      {children}
    </div>
  );
}

/** A choice inside a sentence, on the browser's own menu. */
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
    </span>
  );
}
