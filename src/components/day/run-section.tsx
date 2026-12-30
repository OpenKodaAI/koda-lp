"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Lamp, LampDesk, Sunrise } from "lucide-react";
import { Eyes } from "@/components/eyes";
import { CopyButton } from "@/components/copy-button";
import { Mascot } from "@/koda/mascots/Mascot";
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
        <Words label="How to run it" className="ml-2 font-semibold" options={ways.map((w) => [w.id, w.label] as const)} value={way.id} onChange={(id) => setWay(ways.find((w) => w.id === id)!)} />
      </p>
      <ol ref={list} className="commands">
        {commands.map((command, i) => {
          const at = typed - starts[i]!;
          const done = at >= command.length + 8;
          return (
            <li key={i} data-state={at < 0 ? "later" : done ? "done" : "now"}>
              <Mascot spec={agent(watch[i]!).spec} mood={done ? "sleeping" : at < 0 ? "idle" : "working"} size={82} />
              <code aria-label={command}>
                {at < 0 ? command : command.slice(0, at)}
                {at >= 0 && !done ? <i className="caret" aria-hidden /> : null}
              </code>
              <CopyButton text={command} />
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-3">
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
          <span className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-quiet" aria-pressed={!lit} onClick={() => setLit((on) => !on)}>
              {lit ? <LampDesk className="size-4" aria-hidden /> : <Lamp className="size-4" aria-hidden />}
              {lit ? "Turn off the lamp" : "Turn it back on"}
            </button>
            <button type="button" className="btn btn-sm btn-quiet" onClick={restart}>
              <Sunrise className="size-4" aria-hidden />
              Start the day again
            </button>
          </span>
          <p className="mt-5">
            MIT licensed. Product names and logos belong to their owners. The characters are original to the project.
          </p>
        </div>
      </footer>
    </Section>
  );
}
