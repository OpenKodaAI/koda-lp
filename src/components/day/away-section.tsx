"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import { Power } from "lucide-react";
import { mascotHueColor } from "@/koda/mascots/color";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import type { AgentMood, MascotSpec } from "@/koda/mascots/types";
import { Rail } from "@/koda/plush/rail";
import { Thing } from "@/koda/plush/thing";
import { agent } from "@/koda/team";
import { focusLater } from "@/lib/focus-later";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { createLine, type Line, type Way } from "./away/line";
import { Pocket, type News, type Said, type Tab } from "./away/phone";
import { Show, type Act } from "./show";
import { did, useDeeds } from "./store";
import { Words } from "./words";
import "./away/away.css";

const ways = [
  ["wifi", "your Wi-Fi"],
  ["tailscale", "Tailscale"],
  ["tunnel", "a tunnel"],
  ["relay", "a relay"],
] as const satisfies readonly (readonly [Way, string])[];

const about: Record<Way, string> = {
  wifi: "You are still home. Nothing stands in between.",
  tailscale: "A private line that only your own devices are on.",
  tunnel: "An address of yours that leads to one place only.",
  relay: "It hands on sealed letters. It cannot open them.",
};

/** It hands letters on, and cannot read them. */
const relaySpec: MascotSpec = { seed: "relay", shape: "capsule", hue: "fog", accessory: "sunglasses" };

/** What comes down the line by itself: one for each time it is laid. */
const wires: Omit<News, "key">[] = [
  { who: "juno", text: "Read #413. Two small notes" },
  { who: "rune", text: "All 46 tests are green" },
  { who: "juno", text: "#413 is ready for tomorrow" },
  { who: "rune", text: "Pushed the last commit" },
];

const answers = ["Heard you. It is on my list.", "On it. Look out of the window.", "Written down for tomorrow."];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const sixDigits = () => String(Math.floor(100000 + Math.random() * 900000));
const hueOf = (who: string) => mascotHueColor(agent(who).spec.hue, { l: 0.62, c: 0.15 });

/**
 * The way home. The computer stays at the office with the team, and a line of yarn runs from it to the
 * phone in your hand. What you press there travels down the line, and somebody at the desk gets up.
 */
export function AwaySection() {
  const { migration } = useDeeds();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const near = useInView(root, { margin: "-30% 0px -30% 0px", once: true });
  const live = useInView(root, { margin: "120px" });

  const [way, setWay] = useState<Way>("tailscale");
  const [awake, setAwake] = useState(true);
  const [digits, setDigits] = useState<string>();
  const [matched, setMatched] = useState(false);
  const [tab, setTab] = useState<Tab>("chats");
  const [news, setNews] = useState<News[]>([]);
  const [toast, setToast] = useState<News>();
  const [typing, setTyping] = useState<string>();
  const [said, setSaid] = useState<Said[]>([
    { key: -3, from: "you", text: "Careful with Canada" },
    { key: -2, from: "rune", text: "Canada is in. Letters and all." },
    { key: -1, from: "you", text: "I have to catch my train" },
    { key: 0, from: "rune", text: "Go. I have one question left, and it fits in a pocket." },
  ]);
  const [words, setWords] = useState<{ who: string; text: string }>();
  const [moods, setMoods] = useState<Record<string, AgentMood>>({ juno: "working", bolt: "working" });
  const [nods, setNods] = useState<Record<string, MascotReaction>>({});

  const line = useRef<Line>(null);
  /** Each time the line is laid anew, whatever was on its way for the one before is forgotten. */
  const turn = useRef(0);
  const count = useRef(1);
  const wire = useRef(0);
  const hush = useRef<ReturnType<typeof setTimeout>[]>([]);
  const gone = useRef(false);

  const react = useCallback((who: string, kind: MascotReaction["kind"]) => setNods((all) => ({ ...all, [who]: { kind, key: Number(all[who]?.key ?? 0) + 1 } })), []);
  const mood = (who: string, next?: AgentMood) => setMoods((all) => ({ ...all, [who]: next ?? "idle" }));

  const later = (ms: number, run: () => void) => void hush.current.push(setTimeout(run, ms));
  const speak = (who: string, text: string, ms = 2600) => {
    setWords({ who, text });
    later(ms, () => setWords((now) => (now?.text === text ? undefined : now)));
  };

  /** Somebody at the office sends a line to the phone. */
  const deliver = useCallback(
    async (who: string, text: string) => {
      const mine = turn.current;
      react(who, "nod");
      await line.current?.send(text, true, hueOf(who));
      if (mine !== turn.current || gone.current) return false;
      const item = { key: count.current++, who, text };
      setNews((list) => [...list, item]);
      setToast(item);
      hush.current.push(setTimeout(() => setToast((now) => (now === item ? undefined : now)), 3200));
      return true;
    },
    [react],
  );

  /** Both sides show six digits. When they are the same, the line goes in. */
  const pair = useCallback(
    async (next: Way) => {
      const mine = ++turn.current;
      const same = () => mine === turn.current && !gone.current;
      const final = sixDigits();
      setTyping(undefined);
      setToast(undefined);
      setMatched(false);
      line.current?.plug(false);
      line.current?.route(next);
      if (!reduced) {
        for (let i = 0; i < 11; i++) {
          setDigits(sixDigits());
          await pause(70);
          if (!same()) return;
        }
      }
      setDigits(final);
      await pause(reduced ? 0 : 900);
      if (!same()) return;
      setMatched(true);
      react("juno", "nod");
      line.current?.plug(true);
      await pause(reduced ? 900 : 800);
      if (!same()) return;
      setDigits(undefined);
      await pause(reduced ? 0 : 500);
      if (!same()) return;
      const item = wires[wire.current++ % wires.length]!;
      await deliver(item.who, item.text);
    },
    [deliver, react, reduced],
  );

  // The line is measured against the scene, and hangs again when the window changes.
  useEffect(() => {
    const stage = root.current?.querySelector<HTMLElement>(".away-stage");
    if (!stage) return;
    gone.current = false;
    const find = <T extends Element>(selector: string) => stage.querySelector<T>(selector)!;
    const made = createLine({
      stage,
      outside: [find<SVGPathElement>(".yarn"), find<SVGPathElement>(".yarn-twist")],
      inside: find<SVGPathElement>(".yarn-inside"),
      end: find<HTMLElement>(".away-plug"),
      mail: find<HTMLElement>(".away-mail"),
      still: reduced,
      onHand: () => react("relay", "nod"),
    });
    line.current = made;
    made.plug(true);
    const size = new ResizeObserver(() => made.place());
    size.observe(stage);
    const timers = hush.current;
    return () => {
      gone.current = true;
      size.disconnect();
      made.stop();
      line.current = null;
      timers.forEach(clearTimeout);
    };
  }, [reduced, react]);

  // The first time you get here, you see how a phone is let in.
  const met = useRef(false);
  useEffect(() => {
    if (!near || met.current || reduced) return;
    met.current = true;
    void pair("tailscale");
  }, [near, pair, reduced]);

  const choose = (next: Way) => {
    if (next === way && digits) return;
    setWay(next);
    if (!awake) {
      setAwake(true);
      mood("juno", "working");
    }
    void pair(next);
  };

  const power = () => {
    const on = !awake;
    setAwake(on);
    setDigits(undefined);
    setToast(undefined);
    setTyping(undefined);
    setWords(undefined);
    turn.current++;
    line.current?.plug(on);
    if (on) {
      mood("juno", "working");
      // What was finished in the meantime comes along as soon as somebody is there to hear it.
      later(700, () => void deliver("bolt", "Went on without you. All green"));
    } else later(500, () => speak("bolt", "I go on. This one never sleeps", 4200));
  };

  const answer = async (yes: boolean) => {
    const mine = turn.current;
    const same = () => mine === turn.current && !gone.current;
    did({ migration: yes ? "yes" : "no" });
    focusLater(root.current, ".pocket-composer button");
    setSaid((list) => [...list, { key: count.current++, from: "you", text: yes ? "Approved" : "Not now" }]);
    await line.current?.send(yes ? "Approved" : "Not now", false);
    if (!same()) return;
    react("rune", yes ? "happy" : "nod");
    if (!yes) {
      speak("rune", "Tomorrow, then");
      mood("rune", "idle");
      setTyping("rune");
      await line.current?.send("It can wait", true, hueOf("rune"));
    } else {
      mood("rune", "working");
      speak("rune", "On it!", 1700);
      setTyping("rune");
      await pause(reduced ? 0 : 2100);
      if (!same()) return;
      mood("rune", "success");
      react("rune", "happy");
      await line.current?.send("Two tables, no errors", true, hueOf("rune"));
    }
    if (!same()) return;
    setTyping(undefined);
    setSaid((list) => [...list, { key: count.current++, from: "rune", text: yes ? "Done. Two tables, no errors." : "It can wait. Your yes is still on the table." }]);
  };

  const say = async (text: string) => {
    const mine = turn.current;
    const same = () => mine === turn.current && !gone.current;
    setSaid((list) => [...list, { key: count.current++, from: "you", text }]);
    await line.current?.send(text.length > 26 ? `${text.slice(0, 25)}…` : text, false);
    if (!same()) return;
    const [who, heard, back] = /home|sleep|night/i.test(text)
      ? (["rune", "We live here", "We live here. See you at nine."] as const)
      : /how|going|status|up\b/i.test(text)
        ? (["juno", "Let me count", "Two reviews left. Neither is scary."] as const)
        : (["rune", "Mm-hm", answers[count.current % answers.length]!] as const);
    react(who, "happy");
    speak(who, heard, 1800);
    setTyping(who);
    await pause(reduced ? 200 : 1300);
    if (!same()) return;
    await line.current?.send(back.split(".")[0]!, true, hueOf(who));
    if (!same()) return;
    setTyping(undefined);
    setSaid((list) => [...list, { key: count.current++, from: who, text: back }]);
  };

  /** Echo lays the line over everything there is, and leaves the answer to you. */
  const script = async (act: Act) => {
    await act.wait(5600);
    for (const next of ["tunnel", "relay", "wifi", "tailscale"] as const) {
      await act.press(`[data-way="${next}"]`);
      await act.wait(next === "relay" ? 6600 : 5800);
    }
    if (migration !== "open") return;
    await act.point("[data-yes]");
    act.say("This one is yours");
    await act.wait(2800);
  };

  const runeMood: AgentMood = !awake ? "sleeping" : (moods.rune ?? (migration === "open" ? "waiting" : migration === "yes" ? "success" : "idle"));
  const shown = digits ? `${digits.slice(0, 3)} ${digits.slice(3)}` : undefined;
  const bubble = (who: string) =>
    words?.who === who ? (
      <span key={words.text} className="away-says" role="status">
        {words.text}
      </span>
    ) : null;

  return (
    <section id="away" aria-labelledby="away-title" className="away" data-live={live} data-awake={awake}>
      <Sky />
      <Show who="echo" doing="laying the line" script={script} className="away-show">
        <div ref={root} className="away-room">
          <div className="away-head">
            <h2 id="away-title" className="stop-title">
              Catch your train. The line stays open
            </h2>
            <p className="away-way">
              <span>Reach Koda over</span>
              <Words label="How the phone reaches your computer" options={ways} value={way} onChange={choose} data="way" />
            </p>
            <p className="away-about" aria-live="polite">
              {awake ? about[way] : "Bolt works on a computer that stays on, so that goes on."}
            </p>
          </div>

          <div className="away-stage" data-way={way}>
            {/* Where the yarn holds on, by way. Only their place counts. */}
            {["computer", "pole-1", "pole-2", "pole-3", "relay", "in", "deep", "out", "phone", "loose"].map((name) => (
              <i key={name} data-at={name} aria-hidden />
            ))}

            <div className="away-host" aria-hidden>
              <span className="away-rack">
                <Thing name="rack" width={86} />
                {[0, 1, 2].map((i) => (
                  <i key={i} style={{ "--i": i } as CSSProperties} />
                ))}
              </span>
              <span className="away-who">
                {bubble("bolt")}
                <Mascot spec={agent("bolt").spec} mood={moods.bolt} reaction={nods.bolt} size={92} />
              </span>
            </div>

            <span className="away-mound" aria-hidden>
              <Thing name="mound" width={300} />
            </span>
            {[1, 2, 3].map((n) => (
              <span key={n} className="away-pole" data-n={n} aria-hidden>
                <Thing name="pole" width={62} />
                <Thing name="padlock" width={24} className="away-lock" />
              </span>
            ))}
            <span className="away-relay" aria-hidden>
              <Mascot spec={relaySpec} mood="idle" reaction={nods.relay} size={104} extras={false} />
              <Thing name="stump" width={92} />
            </span>

            <svg className="away-yarn" aria-hidden>
              <path className="yarn-inside" />
              <path className="yarn" />
              <path className="yarn-twist" />
            </svg>

            <div className="away-desk">
              <span className="away-who away-juno">
                {bubble("juno")}
                <Mascot spec={agent("juno").spec} mood={awake ? moods.juno : "sleeping"} reaction={nods.juno} size={118} />
              </span>
              <span className="away-computer" aria-hidden>
                <Thing name="computer" width={168} />
                <span className="away-screen" data-matched={matched}>
                  {shown ? <b className="tabular">{shown}</b> : <Typing />}
                </span>
              </span>
              <span className="away-who away-rune">
                {bubble("rune")}
                <Mascot spec={agent("rune").spec} mood={runeMood} reaction={nods.rune} size={118} />
              </span>
              <Rail className="away-table" height={20} />
            </div>

            <button type="button" className="btn btn-sm away-power" onClick={power}>
              <Power className="size-4" strokeWidth={2} aria-hidden />
              {awake ? "Turn off the computer" : "Turn it on again"}
            </button>

            <span className="away-plug" aria-hidden>
              <i />
            </span>
            <div className="away-mail" aria-hidden />

            <Pocket
              tab={tab}
              onTab={setTab}
              said={said}
              typing={typing}
              open={migration === "open"}
              news={news}
              toast={toast}
              digits={digits}
              matched={matched}
              lost={!awake}
              onAnswer={(yes) => void answer(yes)}
              onSay={(text) => void say(text)}
            />
          </div>
        </div>
      </Show>
    </section>
  );
}

/** Lines of work going by on the computer's screen. */
function Typing() {
  return (
    <>
      {[62, 40, 74, 30, 52].map((width, i) => (
        <i key={i} style={{ width: `${width}%`, "--i": i } as CSSProperties} />
      ))}
    </>
  );
}

/** The sun goes down behind the hills while the section passes, and the evening train goes by. */
function Sky() {
  return (
    <div className="away-sky" aria-hidden>
      <span className="away-sun sunset">
        <Mascot spec={{ seed: "moon", shape: "circle", hue: "honey", accessory: "none" }} mood="sleeping" size={150} extras={false} />
      </span>
      <span className="away-cloud" style={{ "--y": "300px", "--w": "230px", "--t": "95s", "--d": "-20s" } as CSSProperties} />
      <span className="away-cloud" style={{ "--y": "370px", "--w": "340px", "--t": "130s", "--d": "-90s" } as CSSProperties} />
      <span className="away-cloud" style={{ "--y": "250px", "--w": "170px", "--t": "110s", "--d": "-62s" } as CSSProperties} />
      <svg className="away-hills" viewBox="0 0 2400 420" preserveAspectRatio="xMidYMax slice">
        <path fill="var(--hill-1)" d="M0 150 C160 90 300 60 470 96 C640 132 760 170 930 128 C1100 86 1240 44 1420 78 C1600 112 1700 156 1880 124 C2060 92 2220 76 2400 112 V420 H0 Z" />
        <path fill="var(--hill-2)" d="M0 206 C220 168 380 176 560 198 C760 222 900 196 1080 176 C1290 152 1460 180 1640 204 C1840 230 2080 196 2400 176 V420 H0 Z" />
      </svg>
      <span className="away-track">
        <span className="away-train">
          <Thing name="train" width={430} />
        </span>
      </span>
      <svg className="away-hills" viewBox="0 0 2400 420" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="away-grass" x1="0" y1="240" x2="0" y2="400" gradientUnits="userSpaceOnUse">
            <stop stopColor="#33264c" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
        </defs>
        <path fill="url(#away-grass)" d="M0 268 C260 240 460 250 700 262 C940 274 1120 250 1340 246 C1600 242 1820 268 2060 262 C2220 258 2320 250 2400 246 V420 H0 Z" />
      </svg>
      <span className="away-dark sunset" />
      <span className="away-ground" />
    </div>
  );
}
