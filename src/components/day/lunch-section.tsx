"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CircleHelp, Lock } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { Section } from "./section";
import { did, useDeeds } from "./store";
import "./lunch.css";

type Answer = "yes" | "asks" | "no";

/** What an agent may do, from harmless to serious, and what each mode answers (Koda's L09 §5.3). */
const rooms: { name: string; note: string; answers: Record<string, Answer> }[] = [
  { name: "Read", note: "its own files", answers: { plan: "yes", ask: "yes", auto: "yes", full: "yes" } },
  { name: "Edit", note: "its own files", answers: { plan: "no", ask: "asks", auto: "yes", full: "yes" } },
  { name: "Run", note: "a command", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Change", note: "a connected tool", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Send", note: "or publish", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Spend", note: "money", answers: { plan: "no", ask: "asks", auto: "asks", full: "asks" } },
];

const modes = [
  { id: "plan", name: "Plan only", note: "Investigates and proposes a plan, but never changes anything." },
  { id: "ask", name: "Ask first", note: "Reads freely and asks before every change or action." },
  { id: "auto", name: "Auto-edit", note: "Edits files on its own, and asks before anything outside them." },
  { id: "full", name: "Full access", note: "Acts without asking. Money is the one door that never opens by itself." },
];

export function LunchSection() {
  const { mode } = useDeeds();
  const [through, setThrough] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const answers = rooms.map((room) => room.answers[mode]!);
  const blocked = answers.findIndex((answer) => answer !== "yes");
  const stop = blocked < 0 ? rooms.length : blocked;
  const place = stop + (through ? 1 : 0);
  const next = rooms[stop];
  const asking = answers[stop] === "asks";
  const mood: AgentMood = through ? "working" : asking ? "waiting" : "thinking";
  const current = modes.find((m) => m.id === mode)!;

  const choose = (id: string) => {
    clearTimeout(timer.current);
    setThrough(false);
    const first = rooms.find((room) => room.answers[id] !== "yes");
    did({ mode: id, atDoor: first?.answers[id] === "asks" });
  };

  const allowOnce = () => {
    if (through) return;
    setThrough(true);
    did({ atDoor: false });
    timer.current = setTimeout(() => {
      setThrough(false);
      did({ atDoor: true });
    }, 2600);
  };

  return (
    <Section
      id="lunch"
      title="Going to lunch? Decide how far they go"
      intro={
        <p>
          Every agent has a permission mode. Pick one and see where Rune has to stop and wait for you. A
          door that asks waits for your answer, and silence never counts as yes.
        </p>
      }
    >
      <div role="radiogroup" aria-label="Permission mode" className="leash">
        {modes.map((m) => (
          <label key={m.id} className={cn(m.id === mode && "on")}>
            <input type="radio" name="mode" checked={m.id === mode} onChange={() => choose(m.id)} />
            {m.name}
          </label>
        ))}
      </div>

      <div className="corridor" style={{ "--place": place, "--rooms": rooms.length + 1 } as CSSProperties}>
        <div className="corridor-walker">
          <Mascot spec={agent("rune").spec} mood={mood} size={128} label={`Rune, ${through ? "allowed through once" : asking ? "waiting for you" : "planning"}`} />
        </div>
        <ol>
          <li className="room" aria-hidden>
            <span className="room-name">Your desk</span>
          </li>
          {rooms.map((room, i) => {
            const answer = answers[i]!;
            const open = answer === "yes" || (through && i === stop);
            return (
              <li key={room.name} className="room" data-reached={i < place}>
                <span className="door" data-state={open ? "yes" : answer}>
                  <span className="door-panel" />
                  {open ? null : (
                    <span className="door-sign">
                      {answer === "asks" ? <CircleHelp className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                    </span>
                  )}
                </span>
                <span className="room-name">
                  <b>{room.name}</b> {room.note}
                  <span className="sr-only">: {answer === "yes" ? "allowed" : answer === "asks" ? "asks you first" : "not allowed"}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="corridor-says">
        <p aria-live="polite">
          <strong className="font-semibold">{current.name}.</strong> {current.note}
        </p>
        <button type="button" className={cn("btn btn-sm btn-primary", !(asking && next) && "invisible")} onClick={allowOnce} aria-disabled={through}>
          {through ? "Through, once" : "Allow once"}
        </button>
      </div>
      <p className="corridor-small">
        Some doors have no key. Koda’s own data, your SSH keys and saved passwords are closed to every agent
        in every mode, and sending, spending, deleting and publishing start switched off.
      </p>
    </Section>
  );
}
