"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import type { Brand } from "@/koda/brands";
import { mascotHueColor } from "@/koda/mascots/color";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { chapters } from "./schedule";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { moodOf, useDeeds, useTeammate } from "./store";

interface Bar {
  id: string;
  name: string;
  usd: number;
  color: string;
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
  return <Mascot spec={spec} mood={stopped ? "waiting" : moodOf(id, evening.moods[id] ?? mood, deeds, evening, chapters)} size={96} className="perch-koda" />;
}

/** Each provider keeps one colour in every view, as in the app. */
const vendor = { anthropic: "oklch(0.68 0.13 42)", openai: "oklch(0.66 0.13 248)", xai: "oklch(0.66 0.13 296)", ollama: "oklch(0.7 0.09 190)" };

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
    color: vendor[from],
    top: () => (
      <span className="perch-logo">
        <BrandLogo brand={brand} size={28} />
      </span>
    ),
  }));

const views: { id: string; label: string; bars: Bar[]; finding: string }[] = [
  {
    id: "agent",
    label: "Agent",
    bars: byAgent.map(([id, usd]) => {
      const who = agent(id);
      return {
        id,
        name: who.name,
        usd,
        color: mascotHueColor(who.spec.hue, { l: 0.66, c: 0.13 }),
        top: (stopped) => <Perched id={id} stopped={stopped} />,
      };
    }),
    finding: "Rune writes most of the code and spends 40% of the money. That may be exactly right.",
  },
  {
    id: "model",
    label: "Model",
    bars: branded(byModel),
    finding: "More than half went to one model. If you want to save, look there first.",
  },
  {
    id: "provider",
    label: "Provider",
    bars: branded(byProvider),
    finding: "Ollama handled 20.4M tokens on this computer and billed nothing.",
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
            color: mascotHueColor(teammate.spec.hue, { l: 0.66, c: 0.13 }),
            top: () => <Mascot spec={teammate.spec} mood="idle" size={96} className="perch-koda" />,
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

  return (
    <Section
      id="cost"
      title="Rune is expensive. Good to know"
      intro={
        <p>
          Every model call is written down with its tokens and its price, so the bill always has names on
          it. When Koda does not have a number, it says so.
        </p>
      }
    >
      <Show who="echo" doing="doing the sums" script={script} className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-sm:min-h-[82px] text-[clamp(28px,3.2vw,44px)] font-semibold leading-none tracking-[-0.03em]">
          <span className="tabular">{usd(stopped ? limit : TOTAL)}</span>{" "}
          <span className="text-[17px] font-normal tracking-normal text-fg-muted">{stopped ? `spent by day ${lastDay}, then nothing more` : "in 30 days, sample workspace"}</span>
        </p>
        <span role="radiogroup" aria-label="Split the cost by" className="segmented segmented-lg">
          {views.map((v) => (
            <label key={v.id} data-view={v.id} className={cn(v === view && "on")}>
              <input type="radio" name="cost-view" checked={v === view} onChange={() => setView(v)} />
              {v.label}
            </label>
          ))}
        </span>
      </div>

      <figure className="mt-10">
        <ol key={view.id} className="perches" data-stopped={stopped} style={{ "--count": bars.length, "--share": share } as CSSProperties} aria-label={`Cost by ${view.label.toLowerCase()}`}>
          {bars.map((bar, i) => (
            <li key={bar.id} style={{ "--v": bar.usd / max, "--color": bar.color, "--i": i } as CSSProperties}>
              {bar.top(stopped)}
              <span className="perch" />
              <span className="perch-label">
              <b className={bar.id === "yours" ? "whitespace-nowrap" : undefined}>{bar.name}</b>
              <span className="tabular text-fg-muted">
                <span className="max-md:hidden">{usd(bar.usd * share)}</span>
                <span className="md:hidden">{usd(bar.usd * share, 0)}</span>
              </span>
              <span className="tabular text-fg-muted max-sm:hidden">{bar.id === "yours" ? "First day" : `${Math.round((bar.usd / TOTAL) * 100)}%`}</span>
              </span>
            </li>
          ))}
        </ol>
        <figcaption className="mt-6 min-h-[3.2em] max-sm:min-h-[7.6em] text-[17px] text-fg-secondary" aria-live="polite">
          {stopped ? `At this pace the money is gone on day ${lastDay}. Runs wait, nothing is lost, and ${usd(TOTAL - limit, 0)} stays in your account until you say otherwise.` : view.finding}
        </figcaption>
      </figure>
      <div className="budget" style={{ "--at": (limit - 100) / (NO_LIMIT - 100) } as CSSProperties}>
        <label htmlFor="budget">Budget for the month</label>
        <input
          id="budget"
          type="range"
          min={100}
          max={NO_LIMIT}
          step={10}
          value={limit}
          aria-valuetext={stopped ? `${usd(limit, 0)}` : "No limit"}
          onChange={(event) => setLimit(Number(event.target.value))}
        />
        <output htmlFor="budget" className="tabular">
          {limit >= NO_LIMIT ? "No limit" : usd(limit, 0)}
        </output>
      </div>
      </Show>
    </Section>
  );
}
