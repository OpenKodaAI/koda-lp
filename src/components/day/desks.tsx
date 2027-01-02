"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { Rail } from "@/koda/plush/rail";
import { Thing } from "@/koda/plush/thing";
import { liveHref } from "@/koda/site";
import { agent as named, team, type TeamAgent } from "@/koda/team";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useWide } from "@/lib/use-wide";
import type { Row } from "./home-section";
import { Poster, posters } from "./posters";
import type { Deeds } from "./store";

interface DeskProps {
  agent: TeamAgent;
  row: Row;
  reaction?: MascotReaction;
  deeds: Deeds;
  /** Changes what this agent is doing on the list. Nothing: back to the usual. */
  say: (row?: Row) => void;
  later: (ms: number, run: () => void) => void;
  nod: (kind?: MascotReaction["kind"]) => void;
  onApprove: () => void;
  onRetry: () => void;
}

/** The screen of the real app where this happens. */
const inApp: Record<string, string> = {
  nova: "/tasks",
  rune: "/code/acme-web/changes/wt-checkout",
  echo: "/chat/dm-echo",
  juno: "/code/acme-web/pulls/412",
  pixel: "/chat/dm-pixel",
  bolt: "/code/acme-web/pipelines",
  sage: "/agents",
};

/** What is on an agent's desk right now. Everyone keeps something you can touch. */
export function Desk(props: DeskProps) {
  const View = views[props.agent.id] ?? NewDesk;
  return <View {...props} />;
}

/** The agent behind the desk, what they say, your answer right under it, and the work in front of them. */
function Behind({ agent, row, reaction, says, answer, children }: DeskProps & { says: ReactNode; answer?: ReactNode; children: ReactNode }) {
  const wide = useWide();
  return (
    <div className="workplace" role="group" aria-label={`${agent.name}'s desk`}>
      <div className="workplace-who">
        <div className="workplace-top">
          <Mascot spec={agent.spec} mood={row.mood} size={wide ? 208 : 128} reaction={reaction} />
          <div className="desk-says" tabIndex={-1} aria-live="polite">
            <p>{says}</p>
            {answer ? <div>{answer}</div> : null}
          </div>
        </div>
        <Rail className="workplace-edge" />
        <p className="workplace-line">
          <span>
            {agent.name} <span className="text-fg-muted">{agent.role}</span>
          </span>
          <span className="text-fg-secondary">{row.line}</span>
        </p>
      </div>
      <div className="sheet">{children}</div>
      {inApp[agent.id] ? (
        <a className="workplace-app" href={liveHref(inApp[agent.id]!)} target="_blank" rel="noopener" aria-label={`In the app: ${agent.name}'s work`}>
          In the app
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      ) : null}
    </div>
  );
}

/* ---- Juno: a pull request that waits for you ---- */

function JunoDesk(props: DeskProps) {
  const { row, deeds, onApprove } = props;
  const merged = deeds.merged && row.mood === "success";
  return (
    <Behind
      {...props}
      says={merged ? "It is in. Thank you!" : deeds.merged ? "Merging." : "I read every line. Good to go?"}
      answer={
        deeds.merged ? null : (
          <button type="button" className="btn btn-primary" data-approve onClick={onApprove}>
            Approve #412
          </button>
        )
      }
    >
      <b className="sheet-title">Prices live in one file now</b>
      <pre className="paper-diff">
        <span data-kind="del">{"- const plans = [{ name: 'Pro', price: 19 }]"}</span>
        <span data-kind="add">{"+ const plans = loadPlans('config/pricing.yaml')"}</span>
      </pre>
      <svg className="merge" viewBox="0 0 300 58" data-merged={deeds.merged} aria-hidden>
        <path className="merge-main" d="M8 46 H292" />
        <path className="merge-branch" d="M40 46 C70 46 70 12 100 12 H190" />
        <path className="merge-back" d="M190 12 C222 12 222 46 252 46" pathLength={1} />
        <circle cx="40" cy="46" r="7" />
        {[112, 151, 190].map((x) => (
          <circle key={x} cx={x} cy="12" r="7" className="merge-dot" />
        ))}
        <circle cx="252" cy="46" r="9" className="merge-end" />
      </svg>
    </Behind>
  );
}

/* ---- Bolt: forty-six tests on a string of lights, and a red one ---- */

const TESTS = 46;
const RED = 29;

function BoltDesk(props: DeskProps) {
  const { row, deeds, onRetry } = props;
  const running = row.mood === "working";
  const passed = deeds.retried && !running;
  return (
    <Behind
      {...props}
      says={passed ? "All lit. It was just flaky." : running ? "Watching." : "That red one again. Try once more?"}
      answer={
        deeds.retried ? null : (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Retry the run
          </button>
        )
      }
    >
      <span className="lights" data-run={running} role="img" aria-label={passed ? "46 tests passed" : running ? "Running 46 tests" : "45 tests passed, 1 failed"}>
        {Array.from({ length: TESTS }, (_, i) => (
          <i key={i} style={{ "--i": i } as CSSProperties} data-red={(i === RED && !deeds.retried) || undefined} />
        ))}
      </span>
    </Behind>
  );
}

/* ---- Nova: the plan, and who has what ---- */

const plan: { what: string; who: string; done?: boolean }[] = [
  { what: "Prices in one file", who: "rune", done: true },
  { what: "What rivals charge", who: "echo", done: true },
  { what: "Four posters", who: "pixel", done: true },
  { what: "Merge #412", who: "juno" },
  { what: "Keep main green", who: "bolt" },
  { what: "Release notes", who: "sage" },
];

function NovaDesk(props: DeskProps) {
  const { deeds, nod } = props;
  const [who, setWho] = useState(() => plan.map((p) => p.who));
  const [moved, setMoved] = useState<number>();
  const done = plan.map((p) => p.done || (p.who === "juno" && deeds.merged) || (p.who === "bolt" && deeds.retried));
  return (
    <Behind {...props} says={moved === undefined ? "Tap a face to hand the job over." : `${named(who[moved]!).name} has it now.`}>
      <ul className="plan">
        {plan.map((p, i) => (
          <li key={p.what} data-done={done[i]}>
            <button
              type="button"
              aria-label={`${p.what}${done[i] ? ", done" : ""}: ${named(who[i]!).name}. Give it to someone else`}
              onClick={() => {
                setWho((list) => list.map((id, k) => (k === i ? team[(team.findIndex((a) => a.id === id) + 1) % team.length]!.id : id)));
                setMoved(i);
                nod();
              }}
            >
              <Mascot spec={named(who[i]!).spec} mood={done[i] ? "success" : "working"} size={62} extras={false} />
            </button>
            <span>{p.what}</span>
            {done[i] ? <Check className="size-4" strokeWidth={3} aria-hidden /> : null}
          </li>
        ))}
      </ul>
    </Behind>
  );
}

/* ---- Rune: writing code while you watch ---- */

const code = ["function postalPattern(country) {", "  switch (country) {", "    case 'US':", "      return /^\\d{5}(-\\d{4})?$/", "    case 'CA':", "      return /^[A-Z]\\d[A-Z] ?\\d[A-Z]\\d$/i", "  }", "}"].join("\n");

function RuneDesk(props: DeskProps) {
  const { say } = props;
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(reduced ? code.length : 60);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (reduced || stopped) return;
    const timer = setInterval(() => setTyped((n) => (n > code.length + 70 ? 0 : n + 3)), 55);
    return () => clearInterval(timer);
  }, [reduced, stopped]);
  return (
    <Behind
      {...props}
      says={stopped ? "Hands off. Say when." : "Canadian postcodes have letters. Of course they do."}
      answer={
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            setStopped(!stopped);
            say(stopped ? undefined : { mood: "idle", line: "Stopped by you" });
          }}
        >
          {stopped ? "Carry on" : "Stop"}
        </button>
      }
    >
      <pre className="typed" aria-label="Rune is writing a pattern for US and Canadian postcodes">
        {code.slice(0, typed)}
        <i data-on={!stopped} />
      </pre>
    </Behind>
  );
}

/* ---- Echo: free, so ask ---- */

const questions = [
  { id: "friday", ask: "Is Friday free?", big: "Yes", answer: "Nobody else launches that morning.", sources: 2 },
  { id: "prices", ask: "Who raised prices?", big: "$19 → $24", answer: "Rival C, for each Pro seat.", sources: 1 },
];

function EchoDesk(props: DeskProps) {
  const { say, later, nod } = props;
  const [asked, setAsked] = useState<(typeof questions)[number]>();
  const [ready, setReady] = useState(false);
  const turn = useRef(0);
  const ask = (q: (typeof questions)[number]) => {
    const mine = ++turn.current;
    setAsked(q);
    setReady(false);
    nod();
    say({ mood: "thinking", line: `Looking up: ${q.ask}` });
    later(1700, () => {
      if (turn.current !== mine) return;
      setReady(true);
      say({ mood: "success", line: `Answered, with ${q.sources} ${q.sources === 1 ? "source" : "sources"}` });
    });
  };
  return (
    <Behind
      {...props}
      says={asked && !ready ? "One moment." : "Go on, ask."}
      answer={questions.map((q) => (
        <button key={q.id} type="button" className="btn btn-quiet" data-ask={q.id} onClick={() => ask(q)}>
          {q.ask}
        </button>
      ))}
    >
      <div className="answer" data-state={ready ? "ready" : asked ? "looking" : "empty"} aria-live="polite">
        {ready && asked ? (
          <>
            <b>{asked.big}</b>
            <p>{asked.answer}</p>
          </>
        ) : (
          <Thing name="books" width={150} />
        )}
      </div>
    </Behind>
  );
}

/* ---- Pixel: four directions, pick one ---- */

function PixelDesk(props: DeskProps) {
  const { say, nod } = props;
  const [at, setAt] = useState("tap");
  const [picked, setPicked] = useState(false);
  return (
    <Behind {...props} says={picked ? "Good eye. Sending it to Rune." : "Four posters. Which one?"}>
      <Poster key={at} id={at} />
      <div className="wall" role="radiogroup" aria-label="Posters">
        {posters.map((p, i) => (
          <label key={p.id} data-hero={i} data-on={picked && p.id === at}>
            <input
              type="radio"
              name="poster"
              checked={picked && p.id === at}
              onChange={() => {
                setAt(p.id);
                setPicked(true);
                nod("happy");
                say({ mood: "success", line: "Sending your pick to Rune" });
              }}
              aria-label={p.name}
            />
            <Poster id={p.id} />
          </label>
        ))}
      </div>
    </Behind>
  );
}

/* ---- Sage: asleep on finished notes ---- */

function SageDesk(props: DeskProps) {
  const { row, say, later, nod } = props;
  const awake = row.mood !== "sleeping";
  return (
    <Behind
      {...props}
      says={awake ? "Mm? It is all written." : "z z z"}
      answer={
        awake ? null : (
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              nod("curious");
              say({ mood: "idle", line: "Awake. More or less" });
              later(5200, () => say());
            }}
          >
            Wake Sage
          </button>
        )
      }
    >
      <b className="sheet-title">Checkout, rebuilt</b>
      <ul className="notes">
        <li>One tap to pay. Yes, on Safari too.</li>
        <li>Prices with VAT where they should.</li>
        <li>A pricing page you can read in ten seconds.</li>
      </ul>
    </Behind>
  );
}

/** The one you made: an empty desk and good intentions. */
function NewDesk(props: DeskProps) {
  return (
    <Behind
      {...props}
      says="First day! What should I start with?"
      answer={
        <a href="#chat" className="btn btn-quiet" onClick={() => props.nod("happy")}>
          Say hello
        </a>
      }
    >
      <div className="answer">
        <Thing name="pencil" width={96} />
      </div>
    </Behind>
  );
}

const views: Record<string, (props: DeskProps) => ReactNode> = {
  nova: NovaDesk,
  rune: RuneDesk,
  echo: EchoDesk,
  juno: JunoDesk,
  pixel: PixelDesk,
  bolt: BoltDesk,
  sage: SageDesk,
};
