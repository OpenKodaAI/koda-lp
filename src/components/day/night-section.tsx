"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { AtSign, Hash } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { Mention } from "./mention";
import { formatClock } from "./schedule";
import { Section } from "./section";

interface Job {
  /** Minutes since 18:00. */
  at: number;
  name: string;
  who: string;
  trigger: string;
  prompt: ReactNode;
  result: string;
  to: { icon: typeof Hash; label: string };
}

const Token = ({ children }: { children: string }) => (
  <code className="rounded bg-active px-1.5 py-0.5 text-[0.88em]">{children}</code>
);

/** Three automations and one routine of the sample workspace, in the order the night reaches them. */
const jobs: Job[] = [
  {
    at: 8 * 60,
    name: "Hourly health check",
    who: "bolt",
    trigger: "Every hour",
    prompt: "Check that main is green and the last deploy succeeded.",
    result: "main is green again.",
    to: { icon: Hash, label: "eng" },
  },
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
        Good morning. Summarize what changed since <Token>{"{{last_run}}"}</Token>. Start with
        anything that needs Maya today, then flag what <Mention id="rune" /> or <Mention id="juno" />{" "}
        still owe. Keep it under 150 words.
      </>
    ),
    result: "“Quiet night. #412 got a change request from Juno; e2e flaked once on main.”",
    to: { icon: AtSign, label: "Nova" },
  },
];

const START = 18 * 60;
const FIRST = 40;
const LAST = 15 * 60;
const pct = (at: number) => `${((at - FIRST) / (LAST - FIRST)) * 100}%`;

export function NightSection() {
  const [now, setNow] = useState(FIRST);
  // The job that ran most recently, or the next one while the night is young.
  const past = jobs.filter((job) => job.at <= now);
  const job = past.at(-1);
  const awake = job && now - job.at < 40;
  const next = jobs.find((j) => j.at > now);

  return (
    <Section
      id="night"
      title="Leave something for them to do overnight"
      intro={
        <p>
          An automation is an instruction, an agent and a trigger: a schedule, an event in a connected
          tool or a webhook. Drag the night along and see who wakes up.
        </p>
      }
    >
      <div className="night-panel">
        <output htmlFor="night-time" className="night-clock tabular">
          {formatClock(START + now)}
        </output>
        <div className="night-job" aria-live="polite">
          {job ? (
            <>
              <p className="text-fg-muted">
                <strong className="font-semibold text-fg">{job.name}</strong> · {job.trigger}
              </p>
              <p className="mt-3 text-[clamp(18px,1.7vw,23px)] leading-snug">{job.prompt}</p>
              <p className="mt-5 flex flex-wrap items-center gap-x-2 text-fg-secondary">
                <job.to.icon className="size-4 text-fg-muted" aria-hidden />
                <span className="text-fg-muted">{job.to.label}</span>
                <span>{job.result}</span>
              </p>
            </>
          ) : (
            <p className="text-[clamp(18px,1.7vw,23px)] leading-snug text-fg-secondary">
              Everyone is asleep. First up is {agent(next!.who).name} at {formatClock(START + next!.at)}.
            </p>
          )}
        </div>
        <div className="night-line">
          {jobs.map((j) => (
            <button
              key={j.name}
              type="button"
              className="night-stop"
              style={{ "--at": pct(j.at) } as CSSProperties}
              onClick={() => setNow(j.at)}
              aria-label={`${j.name}, ${agent(j.who).name}, ${formatClock(START + j.at)}`}
            >
              <Mascot spec={agent(j.who).spec} mood={j === job && awake ? "working" : j === job && now >= LAST ? "speaking" : "sleeping"} size={76} />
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
            onChange={(event) => setNow(Number(event.target.value))}
            aria-label="Time of night"
            aria-valuetext={formatClock(START + now)}
            style={{ "--at": pct(now) } as CSSProperties}
          />
        </div>
      </div>
    </Section>
  );
}
