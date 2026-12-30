"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Sunrise } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { GitHubIcon } from "@/components/github-icon";
import { REPO_URL } from "@/koda/site";
import { cn } from "@/lib/cn";
import { Section } from "./section";

const ways = [
  { id: "web", label: "In the browser", command: "pnpm dev:web", note: "Opens on sample data. The fastest way to look around and to work on the interface." },
  { id: "app", label: "As a desktop app", command: "pnpm dev", note: "The real Core, with its database on your machine. Connect a model and talk to an agent." },
  { id: "core", label: "Only the Core", command: "pnpm dev:core", note: "No window. The browser interface can attach to it at ?core=attach." },
];

export function RunSection() {
  const [way, setWay] = useState(ways[0]!);
  const commands = [`git clone ${REPO_URL}`, "cd koda && pnpm install", way.command];

  return (
    <Section
      id="run"
      head="stack"
      title="Three commands before bed"
      intro={<p>There are no installers yet, so Koda runs from its source. You need Node 22, pnpm 10 and a couple of minutes.</p>}
    >
      <span role="radiogroup" aria-label="How to run it" className="segmented segmented-lg mt-10">
        {ways.map((w) => (
          <label key={w.id} className={cn(w === way && "on")}>
            <input type="radio" name="way" checked={w === way} onChange={() => setWay(w)} />
            {w.label}
          </label>
        ))}
      </span>
      <ol className="commands">
        {commands.map((command) => (
          <li key={command}>
            <code>{command}</code>
            <CopyButton text={command} />
          </li>
        ))}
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
          <button type="button" className="btn btn-sm btn-quiet" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <Sunrise className="size-4" aria-hidden />
            Start the day again
          </button>
          <p className="mt-5">
            MIT licensed. Product names and logos belong to their owners. The Kodas are original to the project.
          </p>
        </div>
      </footer>
    </Section>
  );
}
