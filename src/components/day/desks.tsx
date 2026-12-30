"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, Check, CircleDashed, GitMerge, GitPullRequest, Play, RotateCcw, Square } from "lucide-react";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { liveHref } from "@/koda/site";
import { agent as named, team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Row } from "./home-section";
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
  const { agent, row, reaction } = props;
  const Top = tops[agent.id] ?? NewDesk;
  return (
    <div className="peek" tabIndex={-1} aria-live="polite" aria-label={`${agent.name}'s desk`} role="group">
      <div className="peek-head">
        <Mascot spec={agent.spec} mood={row.mood} size={112} reaction={reaction} className="-my-3" />
        <p>
          <strong className="font-semibold">{agent.name}</strong>
          <span className="text-fg-secondary">{row.line}</span>
        </p>
        {inApp[agent.id] ? (
          <a className="peek-app" href={liveHref(inApp[agent.id]!)} target="_blank" rel="noopener" aria-label={`See ${agent.name}'s work in the live app`}>
            In the app
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        ) : null}
      </div>
      <Top {...props} />
    </div>
  );
}

const Says = ({ children }: { children: ReactNode }) => <p className="peek-says">{children}</p>;

/* ---- Juno: a pull request that waits for you ---- */

function JunoDesk({ row, deeds, onApprove }: DeskProps) {
  const merged = deeds.merged && row.mood === "success";
  return (
    <>
      <div className="paper" data-merged={deeds.merged}>
        <p className="flex items-start gap-2.5">
          {deeds.merged ? <GitMerge className="mt-1 size-4 shrink-0 text-ai" aria-hidden /> : <GitPullRequest className="mt-1 size-4 shrink-0 text-success" aria-hidden />}
          <span>
            <b className="font-semibold">Read pricing plans from config</b>
            <span className="block text-[14px] text-fg-muted">#412 by Rune · lint, unit, e2e and preview passed</span>
          </span>
        </p>
        <pre className="paper-diff">
          <span data-kind="del">{"- const plans = [{ name: 'Pro', price: 19 }]"}</span>
          <span data-kind="add">{"+ const plans = loadPlans('config/pricing.yaml')"}</span>
        </pre>
        <svg className="merge" viewBox="0 0 300 44" aria-hidden>
          <path className="merge-main" d="M6 34 H294" />
          <path className="merge-branch" d="M40 34 C70 34 70 10 100 10 H190" />
          <path className="merge-back" d="M190 10 C222 10 222 34 252 34" pathLength={1} />
          <circle cx="40" cy="34" r="5" />
          <circle cx="120" cy="10" r="5" className="merge-dot" />
          <circle cx="155" cy="10" r="5" className="merge-dot" />
          <circle cx="190" cy="10" r="5" className="merge-dot" />
          <circle cx="252" cy="34" r="6" className="merge-end" />
        </svg>
      </div>
      {merged ? <Says>It is in. The pricing page now reads its prices from one file.</Says> : <Says>I read every line. Marketing can change a price without asking us again. Good to go?</Says>}
      <div className="peek-actions">
        {deeds.merged ? (
          <span className="flex items-center gap-2 text-[15px] text-success">
            <Check className="size-4" aria-hidden /> {merged ? "Merged by you" : "Merging"}
          </span>
        ) : (
          <button type="button" className="btn btn-primary" data-approve onClick={onApprove}>
            Approve #412
          </button>
        )}
      </div>
    </>
  );
}

/* ---- Bolt: forty-six tests and a red one ---- */

const TESTS = 46;
const RED = 29;

function BoltDesk({ row, deeds, onRetry }: DeskProps) {
  const running = row.mood === "working";
  const passed = deeds.retried && !running;
  return (
    <>
      <div className="paper">
        <p className="flex items-baseline justify-between gap-4">
          <b className="font-semibold">e2e on main</b>
          <span className={cn("tabular text-[14px]", passed ? "text-success" : running ? "text-fg-muted" : "text-danger")}>
            {passed ? "46 passed" : running ? "Running" : "1 failed, 45 passed"}
          </span>
        </p>
        <span className="tests" data-run={running} aria-hidden>
          {Array.from({ length: TESTS }, (_, i) => (
            <i key={i} style={{ "--i": i } as CSSProperties} data-red={(i === RED && !deeds.retried) || undefined} />
          ))}
        </span>
        <p className="font-mono text-[13px] text-fg-secondary">
          {passed ? "cart.spec.ts passed in 6.1s" : running ? "cart.spec.ts, third try" : "cart.spec.ts timed out after 30s, twice"}
        </p>
      </div>
      {passed ? <Says>Green. It was the network, not the code. I will keep an eye on that one.</Says> : <Says>Same test, twice, and nobody touched that code. It smells flaky, not broken.</Says>}
      <div className="peek-actions">
        {deeds.retried ? (
          <span className={cn("flex items-center gap-2 text-[15px]", passed ? "text-success" : "text-fg-muted")}>
            {passed ? <Check className="size-4" aria-hidden /> : <CircleDashed className="size-4" aria-hidden />}
            {passed ? "Main is green" : "Watching the run"}
          </span>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <RotateCcw className="size-4" aria-hidden />
            Retry the run
          </button>
        )}
      </div>
    </>
  );
}

/* ---- Nova: the plan, and who has what ---- */

const plan: { what: string; who: string; done?: boolean }[] = [
  { what: "Fallback for missing pricing config", who: "rune", done: true },
  { what: "Competitor pricing scan", who: "echo", done: true },
  { what: "Four directions for the hero", who: "pixel", done: true },
  { what: "Review and merge #412", who: "juno" },
  { what: "Keep main green", who: "bolt" },
  { what: "Changelog and release notes", who: "sage" },
];

function NovaDesk({ deeds, nod }: DeskProps) {
  const [who, setWho] = useState(() => plan.map((p) => p.who));
  const [moved, setMoved] = useState<number>();
  const done = plan.map((p) => p.done || (p.who === "juno" && deeds.merged) || (p.who === "bolt" && deeds.retried));
  return (
    <>
      <div className="paper">
        <p className="flex items-baseline justify-between gap-4">
          <b className="font-semibold">Friday launch</b>
          <span className="tabular text-[14px] text-fg-muted">
            {done.filter(Boolean).length} of {plan.length}
          </span>
        </p>
        <span className="plan-bar" style={{ "--v": done.filter(Boolean).length / plan.length } as CSSProperties} />
        <ul className="plan">
          {plan.map((p, i) => (
            <li key={p.what} data-done={done[i]}>
              <span className="plan-check">{done[i] ? <Check className="size-3" strokeWidth={3} aria-label="Done" /> : null}</span>
              <span>{p.what}</span>
              <button
                type="button"
                className="plan-who"
                aria-label={`${p.what}: ${named(who[i]!).name}. Give it to someone else`}
                onClick={() => {
                  setWho((list) => list.map((id, k) => (k === i ? team[(team.findIndex((a) => a.id === id) + 1) % team.length]!.id : id)));
                  setMoved(i);
                  nod();
                }}
              >
                <Mascot spec={named(who[i]!).spec} size={34} animated={false} extras={false} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Says>{moved === undefined ? "Everyone has something. Tap a face to give the task to someone else." : `Done. ${named(who[moved]!).name} has it now, and knows why.`}</Says>
    </>
  );
}

/* ---- Rune: writing code while you watch ---- */

const lines = [
  "export function postalPattern(country: Country) {",
  "  switch (country) {",
  "    case 'US':",
  "      return /^\\d{5}(-\\d{4})?$/",
  "    case 'CA':",
  "      return /^[A-Z]\\d[A-Z] ?\\d[A-Z]\\d$/i",
  "  }",
  "}",
];
const LENGTH = lines.join("\n").length;

function RuneDesk({ row, say }: DeskProps) {
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(reduced ? LENGTH : 60);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (reduced || stopped) return;
    const timer = setInterval(() => setTyped((n) => (n > LENGTH + 70 ? 0 : n + 3)), 55);
    return () => clearInterval(timer);
  }, [reduced, stopped]);
  const text = lines.join("\n").slice(0, typed);
  return (
    <>
      <div className="paper">
        <p className="flex items-baseline justify-between gap-4 font-mono text-[13px]">
          <span>src/checkout/validators.ts</span>
          <span className="text-success">+14 −3</span>
        </p>
        <pre className="typed" aria-label="Rune is writing a pattern for US and Canadian postcodes">
          {text}
          <i data-on={!stopped} />
        </pre>
      </div>
      <Says>{stopped ? "Stopped. Nothing is lost; say when." : row.mood === "thinking" ? "Canadian postcodes have letters. Of course they do." : "Two more tests and it is yours to read."}</Says>
      <div className="peek-actions">
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            setStopped(!stopped);
            say(stopped ? undefined : { mood: "idle", line: "Stopped by you, half way through validators.ts" });
          }}
        >
          {stopped ? <Play className="size-3.5" fill="currentColor" aria-hidden /> : <Square className="size-3.5" fill="currentColor" aria-hidden />}
          {stopped ? "Carry on" : "Stop"}
        </button>
      </div>
    </>
  );
}

/* ---- Echo: free, so ask ---- */

const questions = [
  { id: "friday", ask: "Is Friday morning free?", answer: "Yes. Two competitors shipped on Tuesday, and nobody has announced anything for Friday morning.", sources: ["Rival A, changelog", "Rival C, blog"] },
  { id: "prices", ask: "Who changed prices?", answer: "Rival C raised Pro from $19 to $24 a seat. Rival B now gives 30 days to try, up from 14.", sources: ["rival-c, pricing", "rival-b, pricing"] },
  { id: "vat", ask: "VAT in Portugal and Spain?", answer: "The standard rate is 23% in Portugal and 21% in Spain.", sources: ["European Commission, VAT rates"] },
];

function EchoDesk({ say, later, nod }: DeskProps) {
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
      say({ mood: "success", line: `Answered, with ${q.sources.length} ${q.sources.length === 1 ? "source" : "sources"}` });
    });
  };
  return (
    <>
      <div className="paper paper-answer">
        {!asked ? (
          <p className="text-fg-secondary">Nothing on this desk. Give Echo something to look up.</p>
        ) : ready ? (
          <>
            <p>{asked.answer}</p>
            <ol className="sources">
              {asked.sources.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </>
        ) : (
          <span className="searching" role="status">
            <span className="sr-only">Looking it up</span>
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      <Says>{ready ? "I always say where I read it. Next?" : asked ? "One moment." : "I am free. Go on, ask."}</Says>
      <div className="peek-actions">
        {questions.map((q) => (
          <button key={q.id} type="button" className="skill" data-ask={q.id} aria-pressed={asked?.id === q.id} onClick={() => ask(q)}>
            {q.ask}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---- Pixel: four directions, pick one ---- */

const heroes = [
  { name: "Indigo to teal, a soft circle", bg: "linear-gradient(120deg, hsl(250 60% 30%), hsl(200 70% 45%))", ink: "hsl(180 80% 70%)", kind: "circle" },
  { name: "Dark slate, a violet blob", bg: "linear-gradient(120deg, hsl(220 20% 14%), hsl(260 40% 34%))", ink: "hsl(280 70% 72%)", kind: "blob" },
  { name: "Warm sunset, columns", bg: "linear-gradient(120deg, hsl(18 72% 42%), hsl(350 60% 46%))", ink: "hsl(40 90% 80%)", kind: "columns" },
  { name: "Deep green, a mint circle", bg: "linear-gradient(120deg, hsl(160 40% 22%), hsl(190 60% 32%))", ink: "hsl(150 70% 70%)", kind: "circle" },
];

function PixelDesk({ say, nod }: DeskProps) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(false);
  const hero = heroes[at]!;
  return (
    <>
      <div className="paper paper-hero" style={{ background: hero.bg }}>
        <span key={at} className="hero-ink" data-kind={hero.kind} style={{ "--ink": hero.ink } as CSSProperties} />
        <b>Checkout, rebuilt</b>
        <small>Faster and clearer pricing</small>
      </div>
      <div className="heroes" role="radiogroup" aria-label="Hero variations">
        {heroes.map((h, i) => (
          <label key={h.name} data-hero={i + 1} style={{ background: h.bg }} title={h.name}>
            <input
              type="radio"
              name="hero"
              checked={picked && i === at}
              onClick={() => {
                setAt(i);
                setPicked(true);
                nod("happy");
                say({ mood: "success", line: `Exporting number ${i + 1} for Rune` });
              }}
              onChange={() => {}}
              aria-label={h.name}
            />
            {i + 1}
          </label>
        ))}
      </div>
      <Says>{!picked ? "Calm, not shouty, with room for the headline. Which one?" : at === 1 ? "My favourite too. It reads well when it is small." : `Number ${at + 1}. Bold. I will send it to Rune.`}</Says>
    </>
  );
}

/* ---- Sage: asleep on finished notes ---- */

function SageDesk({ row, say, later, nod }: DeskProps) {
  const awake = row.mood !== "sleeping";
  return (
    <>
      <div className="paper">
        <b className="font-semibold">Checkout, rebuilt</b>
        <ul className="notes">
          <li>One tap to pay, on every phone. Yes, Safari too.</li>
          <li>Prices include VAT where they should.</li>
          <li>A pricing page you can read in ten seconds.</li>
        </ul>
        <p className="text-[14px] text-fg-muted">Release notes · draft 3 · ready when #412 is</p>
      </div>
      <Says>{awake ? "Mm? It is all written. Wake me on Friday." : "z z z"}</Says>
      <div className="peek-actions">
        <button
          type="button"
          className="btn btn-quiet"
          aria-disabled={awake}
          onClick={() => {
            if (awake) return;
            nod("curious");
            say({ mood: "idle", line: "Awake. More or less" });
            later(5200, () => say());
          }}
        >
          {awake ? "Awake, more or less" : "Wake Sage"}
        </button>
      </div>
    </>
  );
}

/** The one you made: an empty desk and good intentions. */
function NewDesk({ agent, nod }: DeskProps) {
  return (
    <>
      <div className="paper paper-answer">
        <p className="text-fg-secondary">An empty desk, a new notebook and a very sharp pencil.</p>
      </div>
      <Says>Hi! First day. I am {agent.role.toLowerCase() === "new here" ? "new here" : `your ${agent.role.toLowerCase()}`}. What should I start with?</Says>
      <div className="peek-actions">
        <a href="#chat" className="btn btn-quiet" onClick={() => nod("happy")}>
          Say hello in the channel
        </a>
      </div>
    </>
  );
}

const tops: Record<string, (props: DeskProps) => ReactNode> = {
  nova: NovaDesk,
  rune: RuneDesk,
  echo: EchoDesk,
  juno: JunoDesk,
  pixel: PixelDesk,
  bolt: BoltDesk,
  sage: SageDesk,
};
