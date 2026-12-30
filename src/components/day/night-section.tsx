"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AtSign, Hash } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { Mention } from "./mention";
import { formatClock } from "./schedule";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { clockStore, useDeeds, useTeammate, type Deeds, type Teammate } from "./store";

interface Job {
  /** Minutes since 18:00. */
  at: number;
  name: string;
  who: string;
  trigger: string;
  prompt: ReactNode;
  result?: string;
  to: { icon: typeof Hash; label: string };
}

const Token = ({ children }: { children: string }) => <code className="rounded bg-active px-1.5 py-0.5 text-[0.88em]">{children}</code>;

/** Three automations of the sample workspace, in the order the night reaches them. */
const jobs: Job[] = [
  {
    at: 12 * 60,
    name: "Dependency updates",
    who: "rune",
    trigger: "Wednesdays 6:00 AM",
    prompt: "Check acme/web and acme/internal for outdated dependencies. Group patch and minor updates into one pull request per repo, run the tests, and list anything major separately.",
    result: "Opened acme/web #411 with 9 updates; tests green.",
    to: { icon: AtSign, label: "Rune" },
  },
  {
    at: 13 * 60,
    name: "Competitor pricing watch",
    who: "echo",
    trigger: "Daily 7:00 AM",
    prompt: "Visit the five competitor pricing pages in the research doc. Compare with yesterday’s snapshot and report only real changes: prices, plan names, trial length, promos.",
    result: "Rival C raised Pro from $19 to $24 per seat.",
    to: { icon: Hash, label: "launch" },
  },
  {
    at: 15 * 60,
    name: "Morning digest",
    who: "nova",
    trigger: "Weekdays 9:00 AM",
    prompt: (
      <>
        Good morning. Summarize what changed since <Token>{"{{last_run}}"}</Token>. Start with anything that
        needs an answer, then flag what <Mention id="rune" /> or <Mention id="juno" /> still owe.
      </>
    ),
    to: { icon: AtSign, label: "Nova" },
  },
];

/** Bolt's own routine: every hour, on the hour. */
const hourly: Job = {
  at: 0,
  name: "Hourly health check",
  who: "bolt",
  trigger: "Every hour",
  prompt: "Check that main is green and the last deploy succeeded.",
  // Its result depends on whether anyone retried the run this morning.
  to: { icon: Hash, label: "eng" },
};

/** Nova's digest is about the day this visitor had. */
function digest(deeds: Deeds, teammate: Teammate | null): string[] {
  return [
    deeds.merged ? "You merged #412, so the pricing page is out." : "Juno has been waiting for you on #412 since 9:05.",
    deeds.label === "open"
      ? "The shorter label still needs your yes."
      : deeds.label === "approve"
        ? "The shorter label is in the launch branch."
        : "Rune is changing the label again, as you asked.",
    deeds.retried ? "" : "Nobody retried e2e/cart.spec. Bolt thinks it is flaky.",
    deeds.mode === "full" ? "Rune had Full access over lunch. Nothing caught fire." : deeds.mode === "plan" ? "Rune spent lunch planning, as told." : "",
    deeds.task === "done" ? "KODA-41 is done." : deeds.task === "needs-you" ? "KODA-41 is stuck on a question for you." : "",
    deeds.requested ? "Canadian postcodes are waiting for review in #421." : "",
    teammate ? `${teammate.name} joined the team${teammate.role ? ` as ${teammate.role.toLowerCase()}` : ""}. Say hello.` : "",
  ].filter(Boolean);
}

const START = 18 * 60;
const FIRST = 40;
const LAST = 15 * 60;
const pct = (at: number) => `${((at - FIRST) / (LAST - FIRST)) * 100}%`;
const hours = Array.from({ length: 15 }, (_, i) => (i + 1) * 60);

export function NightSection() {
  const [now, setNow] = useState(FIRST);
  const deeds = useDeeds();
  const teammate = useTeammate();

  // A job holds the stage for the hour after it runs; on every hour in between, Bolt has a look.
  const job = jobs.find((j) => now >= j.at && now < j.at + 60) ?? (now >= LAST ? jobs.at(-1) : undefined);
  const checking = now % 60 < 15 && now >= 60;
  const shown = job ?? (checking ? { ...hourly, result: deeds.retried ? "main is green again." : "e2e/cart.spec is still red. Nobody retried it." } : undefined);
  const junoWaits = !deeds.merged || deeds.label === "open";
  const next = jobs.find((j) => j.at > now);

  useEffect(() => () => clockStore.set(null), []);
  const travel = (to: number) => {
    setNow(to);
    // The status bar's clock comes along while you are in this section.
    clockStore.set(START + to);
  };

  /** The night goes by, and stops wherever someone has work. */
  const script = async (act: Act) => {
    travel(FIRST);
    await act.wait(1400);
    for (let t = FIRST + 10; t <= LAST; t += 10) {
      travel(t);
      const job = jobs.find((j) => j.at === t);
      // The clock keeps its pace, and lingers where there is something to read.
      await act.wait(job ? (job.result ? 3400 : 1200) : 60);
    }
  };

  return (
    <Section
      id="night"
      title="Leave something for them to do overnight"
      intro={
        <p>
          An automation is an instruction, an agent and a trigger: a schedule, an event in a connected tool
          or a webhook. Drag the moon to look ahead and see who wakes up.
        </p>
      }
    >
      <Show who="bolt" doing="keeping watch" script={script}>
      <div className="night-panel">
        <output htmlFor="night-time" className="night-clock tabular">
          {formatClock(START + now)}
        </output>
        <div className="night-job" aria-live="polite">
          {shown ? (
            <>
              <p className="text-fg-muted">
                <strong className="font-semibold text-fg">{shown.name}</strong> · {shown.trigger}
              </p>
              <p className="mt-3 text-[clamp(18px,1.6vw,22px)] leading-snug">{shown.prompt}</p>
              {shown.result ? (
                <p className="mt-5 flex flex-wrap items-center gap-x-2 text-fg-secondary">
                  <shown.to.icon className="size-4 text-fg-muted" aria-hidden />
                  <span className="text-fg-muted">{shown.to.label}</span>
                  <span>{shown.result}</span>
                </p>
              ) : (
                <div className="night-says">
                  <Mascot spec={agent(shown.who).spec} mood="speaking" size={60} />
                  <div>
                    <ul>
                      {digest(deeds, teammate).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-[clamp(18px,1.6vw,22px)] leading-snug text-fg-secondary">
              {junoWaits ? "Everyone but Juno is asleep. Juno is still waiting for you." : "Everyone is asleep."} Bolt opens an eye
              every hour. Next up is {agent(next!.who).name} at{" "}
              {formatClock(START + next!.at)}.
            </p>
          )}
        </div>
        <div className="night-line">
          <span className="night-ticks" aria-hidden>
            {hours.map((at) => (
              <i key={at} style={{ "--at": pct(at) } as CSSProperties} />
            ))}
          </span>
          <button type="button" className="night-stop" style={{ "--at": pct(FIRST + 95) } as CSSProperties} onClick={() => travel((Math.floor(now / 60) + 1) * 60 > 11 * 60 ? 60 : (Math.floor(now / 60) + 1) * 60)} aria-label="Hourly health check, Bolt, every hour">
            <Mascot spec={agent("bolt").spec} mood={checking ? "working" : "sleeping"} size={76} />
            <span className={cn("text-xs", shown?.who === "bolt" ? "font-medium text-fg" : "text-fg-muted")}>every hour</span>
          </button>
          {jobs.map((j) => (
            <button
              key={j.name}
              type="button"
              className="night-stop"
              style={{ "--at": pct(j.at) } as CSSProperties}
              onClick={() => travel(j.at)}
              aria-label={`${j.name}, ${agent(j.who).name}, ${formatClock(START + j.at)}`}
            >
              <Mascot spec={agent(j.who).spec} mood={j !== job ? "sleeping" : j.result ? "working" : "speaking"} size={76} />
              <span className={cn("tabular text-xs", j === job ? "font-medium text-fg" : "text-fg-muted")}>{formatClock(START + j.at)}</span>
            </button>
          ))}
          <input
            id="night-time"
            type="range"
            className="night-range"
            min={FIRST}
            max={LAST}
            step={5}
            value={now}
            onChange={(event) => travel(Number(event.target.value))}
            aria-label="Time of night"
            aria-valuetext={formatClock(START + now)}
            style={{ "--at": pct(now) } as CSSProperties}
          />
        </div>
      </div>
      </Show>
    </Section>
  );
}
