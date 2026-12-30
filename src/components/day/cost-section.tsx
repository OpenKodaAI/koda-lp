import type { CSSProperties } from "react";
import { Mascot } from "@/koda/mascots/Mascot";
import { mascotHueColor } from "@/koda/mascots/color";
import type { AgentMood } from "@/koda/mascots/types";
import { agent } from "@/koda/team";
import { Section } from "./section";

/** "Cost by agent" for the last 30 days in the app's sample report. */
const costs: [id: string, usd: number, mood: AgentMood][] = [
  ["nova", 165.58, "sleeping"],
  ["rune", 344.14, "idle"],
  ["echo", 83.94, "idle"],
  ["juno", 143.32, "sleeping"],
  ["pixel", 81.68, "sleeping"],
  ["bolt", 44.49, "idle"],
  ["sage", 4.84, "sleeping"],
];

const max = Math.max(...costs.map(([, usd]) => usd));
const total = costs.reduce((sum, [, usd]) => sum + usd, 0);
const usd = (n: number, digits = 2) => `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export function CostSection() {
  return (
    <Section
      id="cost"
      title="Rune is expensive. Good to know"
      intro={
        <p>
          Tokens and cost by model, agent and project, next to what is left of your plans. Every model call
          is written down with its tokens and price, and when Koda does not have a number it says so.
        </p>
      }
    >
      <figure className="mt-14">
        <ol className="perches" aria-label="Cost by agent, last 30 days of the sample workspace">
          {costs.map(([id, value, mood]) => {
            const who = agent(id);
            return (
              <li
                key={id}
                title={`${who.name}: ${usd(value)}, ${Math.round((value / total) * 100)}% of the total`}
                style={{ "--v": value / max, "--fur": mascotHueColor(who.spec.hue, { l: 0.66, c: 0.13 }) } as CSSProperties}
              >
                <Mascot spec={who.spec} mood={mood} size={96} className="perch-koda" />
                <span className="perch" />
                <span className="font-medium">{who.name}</span>
                <span className="tabular text-fg-muted max-sm:hidden">{usd(value)}</span>
                <span className="tabular text-fg-muted sm:hidden">{usd(value, 0)}</span>
              </li>
            );
          })}
        </ol>
        <figcaption className="mt-6 text-sm text-fg-muted">
          {usd(total)} in 30 days, a snapshot of the sample workspace.
        </figcaption>
      </figure>
    </Section>
  );
}
