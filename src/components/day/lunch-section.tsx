"use client";

import { useState, type CSSProperties } from "react";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { door, type ThingName } from "@/koda/plush/objects";
import { Plush } from "@/koda/plush/plush";
import { Rail } from "@/koda/plush/rail";
import { Thing } from "@/koda/plush/thing";
import { agent } from "@/koda/team";
import { focusLater } from "@/lib/focus-later";
import { useWide } from "@/lib/use-wide";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds } from "./store";
import "./lunch.css";

type Answer = "yes" | "asks" | "no";

/** What an agent may do, from harmless to serious, and what each mode answers (Koda's L09 §5.3). */
const rooms: { name: string; thing: ThingName; size: number; ask: string; answers: Record<string, Answer> }[] = [
  { name: "Read", thing: "books", size: 66, ask: "", answers: { plan: "yes", ask: "yes", auto: "yes", full: "yes" } },
  { name: "Edit files", thing: "pencil", size: 58, ask: "May I edit AddressForm.tsx?", answers: { plan: "no", ask: "asks", auto: "yes", full: "yes" } },
  { name: "Run commands", thing: "screen", size: 78, ask: "May I run the tests?", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Use your tools", thing: "plug", size: 62, ask: "May I update the page in Notion?", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Send", thing: "mailbox", size: 72, ask: "May I tell #customers?", answers: { plan: "no", ask: "asks", auto: "asks", full: "yes" } },
  { name: "Spend", thing: "piggy", size: 80, ask: "May I spend $12?", answers: { plan: "no", ask: "asks", auto: "asks", full: "asks" } },
];

/** The four modes, as what you leave on the hooks. */
const modes: { id: string; name: string; leaves: { thing: ThingName; size: number; turn?: number }[] }[] = [
  { id: "plan", name: "Plan only", leaves: [{ thing: "notebook", size: 50 }] },
  { id: "ask", name: "Ask first", leaves: [{ thing: "bell", size: 58 }] },
  { id: "auto", name: "Auto-edit", leaves: [{ thing: "key", size: 82, turn: 90 }] },
  {
    id: "full",
    name: "Full access",
    leaves: [
      { thing: "keyRed", size: 86, turn: 128 },
      { thing: "keyBlue", size: 86, turn: 52 },
      { thing: "key", size: 82, turn: 90 },
    ],
  },
];

const leaf = door("cocoa");
/** From the middle of a key to the middle of its ring, in key lengths: that is where it hangs. */
const RING = 0.5 - 26 / 92;

export function LunchSection() {
  const { mode: chosen } = useDeeds();
  const wide = useWide();
  // While Rune shows the four modes, the one you picked waits.
  const [tour, setTour] = useState<string>();
  const mode = tour ?? chosen;
  // Doors you opened by hand, one time each, and whether you said no.
  const [granted, setGranted] = useState(0);
  const [refused, setRefused] = useState(false);

  const answers = rooms.map((room) => room.answers[mode]!);
  const first = answers.findIndex((answer) => answer !== "yes");
  const stop = answers.findIndex((answer, i) => answer !== "yes" && i >= first + granted);
  const place = refused ? 0 : stop < 0 ? rooms.length : stop;
  const asking = !refused && answers[stop] === "asks";
  const locked = !refused && answers[stop] === "no";
  const mood: AgentMood = refused ? "idle" : asking ? "waiting" : locked ? "thinking" : "success";
  const says = refused ? "Fine. I will leave it." : asking ? rooms[stop]!.ask : locked ? "I wrote you a plan." : "All done!";
  const scene = () => document.getElementById("lunch");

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
    focusLater(scene(), "[data-allow]", ".rune-says");
  };
  const refuse = () => {
    setRefused(true);
    did({ atDoor: false });
    focusLater(scene(), "[data-again]");
  };
  const again = () => {
    setRefused(false);
    setGranted(0);
    did({ atDoor: answers.includes("asks") });
    focusLater(scene(), "[data-allow]", ".rune-says");
  };

  /** Rune walks the corridor once per mode. Nobody opens a door for the show. */
  const script = async (act: Act) => {
    setGranted(0);
    setRefused(false);
    for (const id of ["plan", "ask", "auto", "full"]) {
      setTour(id);
      await act.wait(3200);
    }
    setTour(undefined);
    await act.wait(1200);
    await act.point("[data-allow]");
    act.say("Your turn");
    await act.wait(2200);
  };

  const scale = wide ? 1 : 0.62;

  return (
    <Section id="lunch" title="Going to lunch? Leave the right keys">
      <Show who="rune" doing="trying each one" script={script} onTake={() => setTour(undefined)} className="mt-20">
        <div className="hooks" role="radiogroup" aria-label="Permission mode">
          <Rail className="hooks-rail" />
          {modes.map((m) => (
            <label key={m.id} data-on={m.id === mode}>
              <input type="radio" name="mode" checked={m.id === mode} onChange={() => choose(m.id)} />
              <span className="hook">
                {m.leaves.map((leaf, i) => (
                  <span key={i} style={leaf.turn ? { rotate: `${leaf.turn}deg`, translate: `${leaf.size * (wide ? 1 : 0.8) * RING}px -15px` } : undefined}>
                    <Thing name={leaf.thing} width={leaf.size * (wide ? 1 : 0.8)} />
                  </span>
                ))}
              </span>
              {m.name}
            </label>
          ))}
        </div>

        <div className="hall" style={{ "--place": place, "--rooms": rooms.length + 1 } as CSSProperties}>
          <div className="hall-walker">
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
            <Mascot spec={agent("rune").spec} mood={mood} size={wide ? 118 : 72} />
          </div>
          <ol>
            <li className="room" />
            {rooms.map((room, i) => {
              const answer = answers[i]!;
              const open = answer === "yes" || (!refused && answer === "asks" && i < place);
              return (
                <li key={room.name} className="room" data-reached={i < place} data-here={i === place - 1 || undefined}>
                  <span className="door" data-open={open} data-now={i === place && !refused}>
                    <Plush parts={leaf.parts} box={leaf.box} width={74 * scale} seed={`door${i}`} className="door-leaf" />
                    {open ? null : <Thing name={answer === "asks" ? "bell" : "padlock"} width={42 * scale} className="door-sign" />}
                  </span>
                  <Thing name={room.thing} width={room.size * scale} className="room-thing" />
                  <span className="room-name">
                    {room.name}
                    <span className="sr-only">: {answer === "yes" ? "allowed" : answer === "asks" ? "asks you first" : "not allowed"}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </Show>
    </Section>
  );
}
