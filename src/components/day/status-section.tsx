"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import { kodaSource } from "@/koda/site";
import { agent } from "@/koda/team";
import { Section } from "./section";
import "./status.css";

/** Koda's own plan (docs/plan/logic-phase.pt-BR.md). Update with `scripts/sync-koda.mjs`. */
const milestones: { name: string; what: string }[] = [
  { name: "Ground", what: "The specification, the Core process, the database and a typed contract between the two sides." },
  { name: "Spine", what: "Agents, conversations, the sidebar, settings, search and the vault for keys." },
  { name: "Models", what: "Real providers with your own keys or a local model, prices, and a ledger of every call." },
  { name: "Engine", what: "Runs that stream, pause and survive a crash. Tools, permissions, approvals and the sandbox." },
  { name: "Memory", what: "What agents remember, skills, knowledge, attachments and the files they make." },
  { name: "Tools", what: "MCP servers and the services you connect, with several accounts each." },
  { name: "Code", what: "Real Git, worktrees, terminals, pull requests and pipelines on GitHub and GitLab." },
  { name: "Work", what: "Tasks, channels where agents delegate, automations and notifications." },
  { name: "Reports", what: "Where the money went, budgets and the full status bar." },
  { name: "Hands", what: "Agents that use a browser, and later your computer, with a switch that stops them." },
  { name: "Away", what: "Your team from your phone, and work on other machines over SSH." },
  { name: "Release", what: "Security review, performance, signed installers and updates." },
];
/** The milestone being built. Everything before it is closed. */
const NOW = 3;

export function StatusSection() {
  const [at, setAt] = useState(NOW);
  const state = at < NOW ? "Closed" : at === NOW ? "Being built now" : at === NOW + 1 ? "Next" : "Planned";

  return (
    <Section
      id="status"
      title="What is real, as of tonight"
      intro={
        <p>
          The whole interface works on sample data. The Core that runs real agents is being built behind it,
          in the open, in twelve steps counted from zero. Rune is on number three.
        </p>
      }
    >
      <div className="path" style={{ "--at": at, "--count": milestones.length, "--now": NOW } as CSSProperties}>
        <span className="path-koda">
          <Mascot spec={agent("rune").spec} mood={at < NOW ? "success" : at === NOW ? "working" : "thinking"} size={92} />
        </span>
        <ol>
          {milestones.map((m, i) => (
            <li key={m.name}>
              <button type="button" className="stone" data-state={i < NOW ? "done" : i === NOW ? "now" : "later"} aria-pressed={i === at} onClick={() => setAt(i)}>
                <span className="stone-dot">{i < NOW ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i}</span>
                <span className="stone-name">{m.name}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="path-what" aria-live="polite">
        <span className="text-fg-muted">
          Milestone {at}, {state.toLowerCase()}.
        </span>{" "}
        {milestones[at]!.what}
      </p>

      <div className="today">
        <div>
          <h3>In your browser, tonight</h3>
          <p>Every screen, on sample data. Both themes, English and Brazilian Portuguese, checked for accessibility on every route.</p>
        </div>
        <div>
          <h3>On your desktop, tonight</h3>
          <p>Real agents, direct messages, search, model providers and the key vault. Screens without logic yet say “Coming soon”.</p>
        </div>
        <div>
          <h3>Always</h3>
          <p>No account and no Koda server. Your data is a SQLite file and a few folders on your machine, and the code is MIT.</p>
        </div>
      </div>
      <p className="mt-8 text-[15px] text-fg-muted">
        Checked against{" "}
        <a className="link" href={kodaSource.url}>
          koda@{kodaSource.short}
        </a>
        , {kodaSource.date}. Screen by screen in{" "}
        <Link className="link" href="/docs/start/status">
          What works today
        </Link>
        .
      </p>
    </Section>
  );
}
