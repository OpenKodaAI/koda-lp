"use client";

import { type CSSProperties, type ReactNode } from "react";
import { Check, FileText, GitPullRequest } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";

/**
 * Agents answer with more than text: whatever shows it best. These are small versions of the blocks
 * the app has for plans, images, pipelines, sources, pull requests and documents.
 */
const plan = [
  ["Fix the pay button on Safari", "rune"],
  ["Copy for the EU banner", "sage"],
  ["Check it on a real phone", "bolt"],
] as const;

const covers = ["linear-gradient(120deg, #2a1f7a, #2288c3)", "linear-gradient(120deg, #1c212b, #4f3479)", "linear-gradient(120deg, #b85a1e, #bb2f4a)", "linear-gradient(120deg, #22504a, #20767c)"];

const jobs = ["lint", "unit", "e2e", "deploy"];

export const blocks: Record<string, ReactNode> = {
  nova: (
    <ul className="rich rich-list">
      {plan.map(([what, who], i) => (
        <li key={what} style={{ "--i": i } as CSSProperties}>
          <Mascot spec={agent(who).spec} size={26} animated={false} />
          {what}
        </li>
      ))}
    </ul>
  ),
  pixel: (
    <span className="rich rich-covers" role="img" aria-label="Four directions for the hero">
      {covers.map((background, i) => (
        <i key={background} style={{ background, "--i": i } as CSSProperties} />
      ))}
    </span>
  ),
  bolt: (
    <ol className="rich rich-jobs" aria-label="Pipeline on main: everything passed">
      {jobs.map((job, i) => (
        <li key={job} style={{ "--i": i } as CSSProperties}>
          <span>
            <Check className="size-3" strokeWidth={3} aria-hidden />
          </span>
          {job}
        </li>
      ))}
    </ol>
  ),
  echo: (
    <ol className="rich sources" aria-label="Sources">
      <li>Rival A, changelog</li>
      <li>Rival C, blog</li>
    </ol>
  ),
  rune: (
    <span className="rich rich-card">
      <GitPullRequest className="size-4 text-success" aria-hidden />
      <span>
        <b>Pay button answers the first tap</b>
        <small>Draft · +18 −6 · 3 files</small>
      </span>
    </span>
  ),
  juno: (
    <ul className="rich rich-list">
      {["Reads well", "Tests cover the fallback", "One question on line 3"].map((what, i) => (
        <li key={what} style={{ "--i": i } as CSSProperties}>
          <Check className={i < 2 ? "size-4 text-success" : "size-4 text-warning"} aria-hidden />
          {what}
        </li>
      ))}
    </ul>
  ),
  sage: (
    <span className="rich rich-card">
      <FileText className="size-4 text-info" aria-hidden />
      <span>
        <b>Checkout, rebuilt</b>
        <small>Release notes · draft 3</small>
      </span>
    </span>
  ),
};
