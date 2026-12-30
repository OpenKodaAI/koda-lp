"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import type { Brand } from "@/koda/brands";
import { Mascot } from "@/koda/mascots/Mascot";
import type { MascotHue } from "@/koda/mascots/types";
import { tower } from "@/koda/plush/objects";
import { Plush } from "@/koda/plush/plush";
import { Thing } from "@/koda/plush/thing";
import { agent } from "@/koda/team";
import { chapters } from "./schedule";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { Words } from "./words";
import { moodOf, useDeeds, useTeammate } from "./store";

interface Bar {
  id: string;
  name: string;
  usd: number;
  hue: MascotHue;
  /** What stands on the bar: an agent, or a logo. */
  top: (stopped: boolean) => ReactNode;
}

/** A snapshot of the last 30 days in the app's sample report. The three views add up to the same total. */
const byAgent: [id: string, usd: number][] = [
  ["nova", 165.58],
  ["rune", 344.14],
  ["echo", 83.94],
  ["juno", 143.32],
  ["pixel", 81.68],
  ["bolt", 44.49],
  ["sage", 4.84],
];

const evening = chapters.find((c) => c.id === "cost")!;

/** Awake or asleep as on the status bar, whatever happened today. */
function Perched({ id, stopped }: { id: string; stopped?: boolean }) {
  const deeds = useDeeds();
  const { spec, mood } = agent(id);
  return <Mascot spec={spec} mood={stopped ? "waiting" : moodOf(id, evening.moods[id] ?? mood, deeds, evening, chapters)} size={104} className="perch-koda" />;
}

/** Each provider keeps one dye in every view. */
const vendor = { anthropic: "tangerine", openai: "fog", xai: "iris", ollama: "lagoon" } as const satisfies Record<string, MascotHue>;

const byModel: [name: string, usd: number, brand: Brand, from: keyof typeof vendor][] = [
  ["Claude Opus 5.5", 452.32, "claude", "anthropic"],
  ["Claude Sonnet 5.5", 189.69, "claude", "anthropic"],
  ["GPT-6 Astra", 140.88, "openai", "openai"],
  ["Grok 4.7", 56.78, "grok", "xai"],
  ["Claude Haiku 5.5", 20.63, "claude", "anthropic"],
  ["GPT-6 Luna", 7.69, "openai", "openai"],
  ["Qwen3 Coder", 0, "qwen", "ollama"],
];

const byProvider: [name: string, usd: number, brand: Brand, from: keyof typeof vendor][] = [
  ["Anthropic", 662.64, "anthropic", "anthropic"],
  ["OpenAI", 148.57, "openai", "openai"],
  ["xAI", 56.78, "xai", "xai"],
  ["Ollama", 0, "ollama", "ollama"],
];

const branded = (rows: typeof byModel): Bar[] =>
  rows.map(([name, usd, brand, from]) => ({
    id: name,
    name,
    usd,
    hue: vendor[from],
    top: () => (
      <span className="tower-badge">
        <BrandLogo brand={brand} size={30} />
      </span>
    ),
  }));

const views: { id: string; label: string; bars: Bar[]; }[] = [
  {
    id: "agent",
    label: "Agent",
    bars: byAgent.map(([id, usd]) => {
      const who = agent(id);
      return {
        id,
        name: who.name,
        usd,
        hue: who.spec.hue,
        top: (stopped) => <Perched id={id} stopped={stopped} />,
      };
    }),
  },
  {
    id: "model",
    label: "Model",
    bars: branded(byModel),
  },
  {
    id: "provider",
    label: "Provider",
    bars: branded(byProvider),
  },
];

const TOTAL = 867.99;
/** The budget slider ends just past the bill: at the end there is no limit. */
const NO_LIMIT = 900;
const usd = (n: number, digits = 2) => `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export function CostSection() {
  const [view, setView] = useState(views[0]!);
  const teammate = useTeammate();
  // The agent you made is new here: it has a place in the row and nothing on the bill yet.
  const bars: Bar[] =
    view.id === "agent" && teammate
      ? [
          ...view.bars,
          {
            id: "yours",
            name: teammate.name,
            usd: 0,
            hue: teammate.spec.hue,
            top: () => <Mascot spec={teammate.spec} mood="idle" size={104} className="perch-koda" />,
          },
        ]
      : view.bars;
  const max = Math.max(...bars.map((bar) => bar.usd));
  // A budget for the month: when the money is gone, everything waits.
  const [limit, setLimit] = useState(NO_LIMIT);
  const stopped = limit < TOTAL;
  const share = stopped ? limit / TOTAL : 1;
  const lastDay = Math.max(1, Math.floor(share * 30));

  /** Echo does the sums, then tries a smaller budget. */
  const script = async (act: Act) => {
    for (const id of ["model", "provider", "agent"]) {
      await act.press(`[data-view="${id}"]`);
      await act.wait(id === "agent" ? 1400 : 2900);
    }
    await act.point("#budget");
    for (let n = NO_LIMIT; n >= 500; n -= 20) {
      setLimit(n);
      await act.wait(60);
    }
    act.say("What if we stop at $500?");
    await act.wait(3200);
    setLimit(NO_LIMIT);
    await act.wait(600);
  };

  // Towers are as wide as their column.
  const row = useRef<HTMLOListElement>(null);
  const [wide, setWide] = useState(120);
  const [tall, setTall] = useState(300);
  useEffect(() => {
    const node = row.current;
    if (!node) return;
    const size = new ResizeObserver(() => {
      setWide(Math.max(34, Math.min(132, Math.floor(node.clientWidth / Math.max(7, bars.length) - (window.innerWidth < 760 ? 7 : 28)))));
      setTall(window.innerWidth < 760 ? 200 : 262);
    });
    size.observe(node);
    return () => size.disconnect();
  }, [view.id, bars.length]);

  return (
    <Section id="cost" title="Rune is expensive. Good to know">
      <Show who="echo" doing="doing the sums" script={script} perch className="mt-8 max-sm:mt-16">
        <p className="bill">
          <strong className="tabular">{usd(stopped ? limit : TOTAL)}</strong>
          <Words label="Split the cost by" data="view" options={views.map((v) => [v.id, `by ${v.label.toLowerCase()}`] as const)} value={view.id} onChange={(id) => setView(views.find((v) => v.id === id)!)} />
        </p>

        <ol ref={row} key={view.id} className="towers" style={{ "--count": bars.length } as CSSProperties} aria-label={`Cost of 30 days, by ${view.label.toLowerCase()}`}>
          {bars.map((bar, i) => (
            <Tower key={bar.id} bar={bar} full={Math.max(18, Math.round((bar.usd / max) * tall))} share={share} stopped={stopped} width={wide} index={i} />
          ))}
        </ol>

        <div className="budget" style={{ "--at": (limit - 100) / (NO_LIMIT - 100) } as CSSProperties}>
          <label htmlFor="budget">Budget</label>
          <span className="budget-walk">
            <Thing name="piggy" width={78} className="budget-pig" />
            <input
              id="budget"
              type="range"
              min={100}
              max={NO_LIMIT}
              step={10}
              value={limit}
              aria-valuetext={stopped ? `${usd(limit, 0)}, gone on day ${lastDay}` : "No limit"}
              onChange={(event) => setLimit(Number(event.target.value))}
            />
          </span>
          <output htmlFor="budget">{stopped ? `${usd(limit, 0)}. Work waits from day ${lastDay}` : "No limit"}</output>
        </div>
      </Show>
    </Section>
  );
}

/** As tall as they cost, in their own fur. A budget lets the tower sink into the floor. */
function Tower({ bar, full, share, stopped, width, index }: { bar: Bar; full: number; share: number; stopped: boolean; width: number; index: number }) {
  const { box, parts } = useMemo(() => tower(bar.hue, width, full), [bar.hue, width, full]);
  return (
    <li style={{ "--i": index } as CSSProperties}>
      <span className="tower-top">{bar.top(stopped)}</span>
      <span className="tower-body" style={{ height: full * share }}>
        <Plush parts={parts} box={box} width={width} seed={bar.id} />
      </span>
      <span className="tower-name">
        <b>{bar.name}</b>
        <span className="tabular">{bar.id === "yours" ? "First day" : usd(bar.usd * share, width < 60 ? 0 : 2)}</span>
      </span>
    </li>
  );
}
