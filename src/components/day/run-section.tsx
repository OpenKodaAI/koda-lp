"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Eyes } from "@/components/eyes";
import { CopyButton } from "@/components/copy-button";
import { Mascot } from "@/koda/mascots/Mascot";
import { Thing } from "@/koda/plush/thing";
import { REPO_URL } from "@/koda/site";
import { agent } from "@/koda/team";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { chapters } from "./schedule";
import { Section } from "./section";
import { Words } from "./words";
import { askForNewDay, useChapter } from "./store";

const ways = [
  { id: "web", label: "in the browser", command: "pnpm dev:web" },
  { id: "app", label: "as an app", command: "pnpm dev" },
  { id: "core", label: "without a window", command: "pnpm dev:core" },
];
/** Who stays up for each command, and goes to sleep when it is done. */
const watch = ["rune", "bolt", "nova"];

export function RunSection() {
  const [way, setWay] = useState(ways[0]!);
  const [lit, setLit] = useState(true);
  const here = chapters[useChapter()]?.id === "run";

  // With the lamp off, moonlight comes through the window. Leaving the section turns it back on.
  useEffect(() => {
    if (!here) setLit(true);
  }, [here]);
  useEffect(() => {
    const night = document.querySelector<HTMLElement>("[data-night]");
    if (night) night.dataset.lamp = lit ? "on" : "off";
  }, [lit]);

  const restart = () => {
    setLit(true);
    askForNewDay();
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.querySelector<HTMLElement>("#top h1")?.focus({ preventScroll: true });
  };

  // The commands write themselves the first time you get here, one after the other.
  const list = useRef<HTMLOListElement>(null);
  const reached = useInView(list, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(Infinity);
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setTyped(0);
  }, []);
  useEffect(() => {
    if (!reached || reduced) return;
    const timer = setInterval(() => setTyped((n) => (n > 400 ? Infinity : n + 1)), 34);
    return () => clearInterval(timer);
  }, [reached, reduced]);

  const commands = [`git clone ${REPO_URL}`, "cd koda && pnpm install", way.command];
  // Where each command starts on the one line of time they share, with a breath in between.
  const starts = commands.map((_, i) => commands.slice(0, i).reduce((sum, c) => sum + c.length + 16, 0));

  return (
    <Section
      id="run"
      title="Three commands before bed"
    >
      <p className="mt-8 text-[20px]">
        Open it{" "}
        <Words label="How to run it" className="font-semibold sm:ml-2" options={ways.map((w) => [w.id, w.label] as const)} value={way.id} onChange={(id) => setWay(ways.find((w) => w.id === id)!)} />
      </p>
      <ol ref={list} className="commands">
        {commands.map((command, i) => {
          const at = typed - starts[i]!;
          const done = at >= command.length + 8;
          return (
            <li key={i} data-state={at < 0 ? "later" : done ? "done" : "now"}>
              <Mascot spec={agent(watch[i]!).spec} mood={done ? "sleeping" : at < 0 ? "idle" : "working"} size={82} />
              <code>
                {/* The whole command: heard at once, and it keeps the place of the one being written. */}
                <span>{command}</span>
                <b aria-hidden>
                  {at < 0 ? command : command.slice(0, at)}
                  {at >= 0 && !done ? <i className="caret" /> : null}
                </b>
              </code>
              <CopyButton text={command} />
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/docs" className="btn btn-primary">
          Read the docs
          <Eyes />
        </Link>
        <a href={REPO_URL} className="btn btn-quiet">
          Star it on GitHub
        </a>
      </div>
      <footer className="goodnight">
        <p className="goodnight-word">Good night.</p>
        <div>
          <div className="bedtime">
            <button type="button" aria-pressed={!lit} onClick={() => setLit((on) => !on)}>
              <Thing name="lamp" width={96} />
              <span>{lit ? "Turn off the lamp" : "Turn it back on"}</span>
            </button>
            <button type="button" onClick={restart}>
              <Mascot spec={{ seed: "moon", shape: "circle", hue: "honey", accessory: "none" }} mood="sleeping" size={84} extras={false} />
              <span>Start the day again</span>
            </button>
          </div>
          <p>MIT licensed. Logos belong to their owners, the characters to Koda.</p>
        </div>
      </footer>
    </Section>
  );
}
