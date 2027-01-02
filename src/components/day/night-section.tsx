"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { formatClock } from "./schedule";
import { Section } from "./section";
import { Show, type Act } from "./show";
import "./night.css";
import { clockStore, useDeeds, useTeammate, type Deeds, type Teammate } from "./store";

interface Job {
  /** Minutes since 18:00. */
  at: number;
  name: string;
  who: string;
  result?: string;
}

/** Three automations of the sample workspace, in the order the night reaches them. */
const jobs: Job[] = [
  {
    at: 12 * 60,
    name: "Dependency updates",
    who: "rune",
    result: "Opened acme/web #411 with 9 updates; tests green.",
  },
  {
    at: 13 * 60,
    name: "Competitor pricing watch",
    who: "echo",
    result: "Rival C raised Pro from $19 to $24 per seat.",
  },
  {
    at: 15 * 60,
    name: "Morning digest",
    who: "nova",
  },
];

/** Bolt's own routine: every hour, on the hour. */
const hourly: Job = {
  at: 0,
  name: "Hourly health check",
  who: "bolt",
  // Its result depends on whether anyone retried the run this morning.
};

/** Nova's digest is about the day this visitor had. */
function digest(deeds: Deeds, teammate: Teammate | null): string[] {
  return [
    deeds.merged ? "You merged #412." : "Juno still waits for you on #412.",
    teammate ? `${teammate.name} joined. Say hello.` : "",
    deeds.requested ? "Canadian postcodes are in review." : "",
    deeds.retried ? "" : "The cart test is still red.",
    deeds.task === "done" ? "KODA-41 is done." : deeds.task === "needs-you" ? "KODA-41 has a question for you." : "",
    deeds.migration === "yes" ? "Staging has the new addresses." : deeds.migration === "open" ? "Rune still wants to migrate staging." : "",
    deeds.label === "open" ? "The shorter label needs your yes." : "",
    deeds.mode === "full" ? "Rune had every key. Nothing caught fire." : "",
  ]
    .filter(Boolean)
    .slice(0, 4);
}
/** Fixed, so that server and browser draw the same sky. */
const stars: [x: number, y: number, size: number][] = [
  [3, 38, 3], [50, 19, 2], [14, 44, 2], [37, 27, 4], [58, 25, 2], [29, 36, 2], [34, 18, 3], [38, 50, 2], [49, 6, 2], [46, 33, 2],
  [52, 44, 3], [56, 14, 2], [61, 33, 2], [66, 7, 3], [70, 24, 2], [74, 46, 2], [79, 12, 4], [83, 34, 2], [88, 20, 2], [92, 8, 2], [96, 38, 3],
];
/** Where everyone sleeps, along the hill. */
const beds: Record<string, string> = { bolt: "13%", rune: "62%", echo: "75%", nova: "89%" };

const START = 18 * 60;
const FIRST = 40;
const LAST = 15 * 60;

export function NightSection() {
  const [now, setNow] = useState(FIRST);
  const deeds = useDeeds();
  const teammate = useTeammate();

  // A job holds the stage for the hour after it runs; on every hour in between, Bolt has a look.
  const job = jobs.find((j) => now >= j.at && now < j.at + 60) ?? (now >= LAST ? jobs.at(-1) : undefined);
  const checking = now % 60 < 15 && now >= 60;
  const shown = job ?? (checking ? { ...hourly, result: deeds.retried ? "main is green again." : "The cart test is still red." } : undefined);
  const junoWaits = !deeds.merged || deeds.label === "open";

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

  const at = (now - FIRST) / (LAST - FIRST);
  // It gets light from five on.
  const dawn = Math.max(0, Math.min(1, (now - 11 * 60) / (3.4 * 60)));
  const sky = { "--at": at, "--dawn": dawn } as CSSProperties;
  const morning = now >= 13 * 60;

  return (
    <Section id="night" title="Leave something for the night">
      <Show who="bolt" doing="keeping watch" script={script} className="mt-12">
        <div className="sky" style={sky}>
          <span className="stars" aria-hidden>
            {stars.map(([x, y, r], i) => (
              <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: r, height: r, "--i": i } as CSSProperties} />
            ))}
          </span>

          <output htmlFor="night-time" className="night-clock tabular">
            {formatClock(START + now)}
          </output>

          <span className="moon">
            <Mascot spec={{ seed: "moon", shape: "circle", hue: "honey", accessory: "none" }} mood={morning ? "success" : checking || job ? "idle" : "sleeping"} size={118} extras={false} />
          </span>

          <div className="night-says" aria-live="polite" data-who={shown?.who ?? ""} style={{ "--bed": beds[shown?.who ?? ""] } as CSSProperties}>
            {shown ? (
              <>
                <b>{shown.name}</b>
                {shown.result ? (
                  <p>{shown.result}</p>
                ) : (
                  <ul>
                    {digest(deeds, teammate).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
              </>
            ) : junoWaits && now < 90 ? (
              <p>Only Juno is up. Waiting for you.</p>
            ) : null}
          </div>

          <span className="hills" aria-hidden />
          <button type="button" className="sleeper" style={{ "--x": beds.bolt } as CSSProperties} onClick={() => travel((Math.floor(now / 60) + 1) * 60 > 11 * 60 ? 60 : (Math.floor(now / 60) + 1) * 60)} aria-label="Hourly health check, Bolt, every hour">
            <Mascot spec={agent("bolt").spec} mood={checking ? "working" : "sleeping"} size={104} />
            <span data-on={shown?.who === "bolt"}>every hour</span>
          </button>
          {jobs.map((j) => (
            <button key={j.name} type="button" className="sleeper" style={{ "--x": beds[j.who] } as CSSProperties} onClick={() => travel(j.at)} aria-label={`${j.name}, ${agent(j.who).name}, ${formatClock(START + j.at)}`}>
              <Mascot spec={agent(j.who).spec} mood={j !== job ? "sleeping" : j.result ? "working" : "speaking"} size={104} />
              <span data-on={j === job} className="tabular">
                {formatClock(START + j.at)}
              </span>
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
          />
        </div>
      </Show>
    </Section>
  );
}
