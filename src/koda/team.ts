import type { AgentMood, MascotSpec } from "./mascots/types";

export interface TeamAgent {
  id: string;
  name: string;
  role: string;
  /** What the agent is doing in Koda's own sample workspace. */
  line: string;
  mood: AgentMood;
  spec: MascotSpec;
}

/** The seven agents of Koda's sample workspace (koda/src/renderer/src/mocks/agents.ts). */
export const team: TeamAgent[] = [
  {
    id: "nova",
    name: "Nova",
    role: "Team lead",
    line: "Splitting the launch work across the team",
    mood: "working",
    spec: { seed: "nova", shape: "diamond", hue: "tangerine", accessory: "crown" },
  },
  {
    id: "rune",
    name: "Rune",
    role: "Builder",
    line: "Reading src/checkout/validators.ts",
    mood: "thinking",
    spec: { seed: "rune", shape: "square", hue: "moss", accessory: "beanie" },
  },
  {
    id: "echo",
    name: "Echo",
    role: "Research",
    line: "Free. Always cites the source",
    mood: "idle",
    spec: { seed: "echo", shape: "drop", hue: "sky", accessory: "glasses" },
  },
  {
    id: "juno",
    name: "Juno",
    role: "Reviewer",
    line: "Waiting for your call on PR #412",
    mood: "waiting",
    spec: { seed: "juno", shape: "cloud", hue: "iris", accessory: "monocle" },
  },
  {
    id: "pixel",
    name: "Pixel",
    role: "Design",
    line: "Four hero variations are ready",
    mood: "success",
    spec: { seed: "pixel", shape: "star", hue: "orchid", accessory: "earring" },
  },
  {
    id: "bolt",
    name: "Bolt",
    role: "CI watch",
    line: "e2e/cart.spec failed twice on main",
    mood: "error",
    spec: { seed: "bolt", shape: "bean", hue: "coral", accessory: "headphones" },
  },
  {
    id: "sage",
    name: "Sage",
    role: "Docs",
    line: "Asleep. Release notes are drafted",
    mood: "sleeping",
    spec: { seed: "sage", shape: "capsule", hue: "lagoon", accessory: "scarf" },
  },
];

export const agent = (id: string): TeamAgent => {
  const found = team.find((a) => a.id === id);
  if (!found) throw new Error(`No agent called ${id}`);
  return found;
};

/** Koda's own character, used as the mark. */
export const kodaSpec: MascotSpec = { seed: "koda", shape: "circle", hue: "iris", accessory: "none" };
