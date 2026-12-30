"use client";

import { useState, type CSSProperties } from "react";
import { CircleHelp, Lock } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { focusLater } from "@/lib/focus-later";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds } from "./store";
import "./lunch.css";

type Answer = "yes" | "asks" | "no";

/** What an agent may do, from harmless to serious, and what each mode answers (Koda's L09 §5.3). */
const rooms: { name: string; note: string; ask: string; answers: Record<string, Answer> }[] = [
  { name: "Read", note: "its own files", ask: "", answers: { plan: "yes", ask: "yes", auto: "yes", full: "yes" } },
  { name: "Edit", note: "its own files", ask: "May I edit AddressForm.tsx?", answers: { plan: "no", ask: "asks", auto: "yes", full: "yes" } },
  { name: "Run", note: "a command", ask: "May I run pnpm test checkout?", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Change", note: "a connected tool", ask: "May I update the launch page in Notion?", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Send", note: "or publish", ask: "May I tell #customers it is fixed?", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Spend", note: "money", ask: "May I spend $12 on a photo?", answers: { plan: "no", ask: "asks", auto: "asks", full: "asks" } },
];

const modes = [
  { id: "plan", name: "Plan only", note: "Investigates and proposes a plan, but never changes anything." },
  { id: "ask", name: "Ask first", note: "Reads freely and asks before every change or action." },
  { id: "auto", name: "Auto-edit", note: "Edits files on its own, and asks before anything outside them." },
  { id: "full", name: "Full access", note: "Acts without asking. Money is the one door that never opens by itself." },
];

export function LunchSection() {
  const { mode: chosen } = useDeeds();
  // While Rune shows the four modes, the one you picked stays in the drawer.
  const [tour, setTour] = useState<string>();
  const mode = tour ?? chosen;
  // Doors you opened by hand, one time each, and whether you said no.
  const [granted, setGranted] = useState(0);
  const [refused, setRefused] = useState(false);

  const answers = rooms.map((room) => room.answers[mode]!);
  const first = answers.findIndex((answer) => answer !== "yes");
  const stop = answers.findIndex((answer, i) => answer !== "yes" && i >= first + granted);
  const place = refused ? 0 : stop < 0 ? rooms.length : stop;
  const door = rooms[stop];
  const asking = !refused && answers[stop] === "asks";
  const locked = !refused && answers[stop] === "no";
  const mood: AgentMood = refused ? "idle" : asking ? "waiting" : locked ? "thinking" : "success";
  const current = modes.find((m) => m.id === mode)!;
  const says = refused ? "Fine. I will leave it." : asking ? door!.ask : locked ? "I wrote you a plan instead." : "All done. Back to work.";

  const choose = (id: string) => {
    setTour(undefined);
    setGranted(0);
    setRefused(false);
    const at = rooms.find((room) => room.answers[id] !== "yes");
    did({ mode: id, atDoor: at?.answers[id] === "asks" });
  };
  const allow = () => {
    const next = granted + 1;
    setGranted(next);
    did({ atDoor: answers.some((answer, i) => answer === "asks" && i >= first + next) });
    focusLater(document.getElementById("lunch"), "[data-allow]", ".rune-says");
  };
  const refuse = () => {
    setRefused(true);
    did({ atDoor: false });
    focusLater(document.getElementById("lunch"), "[data-again]");
  };
  const again = () => {
    setRefused(false);
    setGranted(0);
    did({ atDoor: answers.includes("asks") });
    focusLater(document.getElementById("lunch"), "[data-allow]", ".rune-says");
  };

  /** Rune walks the corridor once per mode. Nobody opens a door for the show. */
  const script = async (act: Act) => {
    setGranted(0);
    setRefused(false);
    for (const id of ["plan", "ask", "auto", "full"]) {
      setTour(id);
      await act.wait(3400);
    }
    setTour(undefined);
    await act.wait(1200);
    await act.point("[data-allow]");
    act.say("Your turn");
    await act.wait(2400);
  };

  return (
    <Section
      id="lunch"
      title="Going to lunch? Decide how far they go"
      intro={
        <p>
          Every agent has a permission mode. Pick one and Rune walks as far as it reaches. A door that asks
          waits for your answer, and silence never counts as yes.
        </p>
      }
    >
      <Show who="rune" doing="trying each mode" script={script} onTake={() => setTour(undefined)}>
      <div role="radiogroup" aria-label="Permission mode" className="leash">
        {modes.map((m) => (
          <label key={m.id} className={cn(m.id === mode && "on")}>
            <input type="radio" name="mode" checked={m.id === mode} onChange={() => choose(m.id)} />
            {m.name}
          </label>
        ))}
      </div>

      <div className="corridor" style={{ "--place": place, "--rooms": rooms.length + 1 } as CSSProperties}>
        <div className="corridor-walker" data-late={place > 3 || undefined} data-early={place < 1 || undefined}>
          <div className="rune-says" tabIndex={-1} aria-live="polite">
            <p>{says}</p>
            {asking ? (
              <span>
                <button type="button" className="btn btn-sm btn-primary" data-allow onClick={allow}>
                  Allow once
                </button>
                <button type="button" className="btn btn-sm btn-quiet" onClick={refuse}>
                  No
                </button>
              </span>
            ) : refused || (!locked && granted > 0) ? (
              <span>
                <button type="button" className="btn btn-sm btn-quiet" data-again onClick={again}>
                  Walk again
                </button>
              </span>
            ) : null}
          </div>
          <Mascot key="rune" spec={agent("rune").spec} mood={mood} size={128} />
        </div>
        <ol>
          <li className="room" aria-hidden>
            <span className="room-name">Your desk</span>
          </li>
          {rooms.map((room, i) => {
            const answer = answers[i]!;
            const open = answer === "yes" || (!refused && answer === "asks" && i < place);
            return (
              <li key={room.name} className="room" data-reached={i < place}>
                <span className="door" data-state={open ? "yes" : answer} data-now={i === place && !refused}>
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
      </div>
      <p className="corridor-small">
        Some doors have no key. Koda’s own data, your SSH keys and saved passwords are closed to every agent
        in every mode, and sending, spending, deleting and publishing start switched off.
      </p>
      </Show>
    </Section>
  );
}
