"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { ArrowRight, Check, Lamp, LampDesk, Sunrise } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { GitHubIcon } from "@/components/github-icon";
import { REPO_URL } from "@/koda/site";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { chapters } from "./schedule";
import { Section } from "./section";
import { askForNewDay, useChapter } from "./store";

const ways = [
  { id: "web", label: "In the browser", command: "pnpm dev:web", note: "Opens with the sample team inside. The fastest way to look around." },
  { id: "app", label: "As a desktop app", command: "pnpm dev", note: "Your own team, with its database on your machine. Connect a model and say good morning." },
  { id: "core", label: "Only the Core", command: "pnpm dev:core", note: "No window. Open the interface in a browser and attach to it with ?core=attach." },
];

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
      head="stack"
      title="Three commands before bed"
      intro={<p>Koda is open source and runs from its repository. With Node 22 and pnpm 10 it takes a couple of minutes.</p>}
    >
      <span role="radiogroup" aria-label="How to run it" className="segmented segmented-lg mt-10">
        {ways.map((w) => (
          <label key={w.id} className={cn(w === way && "on")}>
            <input type="radio" name="way" checked={w === way} onChange={() => setWay(w)} />
            {w.label}
          </label>
        ))}
      </span>
      <ol ref={list} className="commands">
        {commands.map((command, i) => {
          const at = typed - starts[i]!;
          const done = at >= command.length + 8;
          return (
            <li key={i} data-state={at < 0 ? "later" : done ? "done" : "now"}>
              <code aria-label={command}>
                {done ? (
                  <span className="commands-done" aria-hidden>
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                ) : null}
                {at < 0 ? command : command.slice(0, at)}
                {at >= 0 && !done ? <i className="caret" aria-hidden /> : null}
              </code>
              <CopyButton text={command} />
            </li>
          );
        })}
      </ol>
      <p className="mt-5 min-h-[3em] max-w-[44em] text-fg-muted" aria-live="polite">
        {way.note}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/docs" className="btn btn-primary">
          Read the docs
          <ArrowRight className="size-4" aria-hidden />
        </Link>
        <a href={REPO_URL} className="btn btn-quiet">
          <GitHubIcon className="size-4" />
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
