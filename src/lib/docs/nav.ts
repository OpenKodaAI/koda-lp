export interface DocLink {
  slug: string;
  title: string;
}

export interface DocSection {
  id: string;
  label: string;
  /** The agent of the sample team who looks after this part of the docs. */
  host: string;
  about: string;
  pages: DocLink[];
}

/** The order of the docs. Each page is content/docs/<slug>.mdx. */
export const sections: DocSection[] = [
  {
    id: "start",
    label: "Start here",
    host: "nova",
    about: "What Koda is, how to run it and what is real today.",
    pages: [
      { slug: "start/what-is-koda", title: "What Koda is" },
      { slug: "start/run", title: "Run it" },
      { slug: "start/tour", title: "A ten-minute tour" },
      { slug: "start/status", title: "What works today" },
    ],
  },
  {
    id: "team",
    label: "Your team",
    host: "pixel",
    about: "Agents, how they look, what they know and how they work.",
    pages: [
      { slug: "team/agents", title: "Agents" },
      { slug: "team/create", title: "Create an agent" },
      { slug: "team/moods", title: "Faces and moods" },
      { slug: "team/memory-knowledge", title: "Memory and knowledge" },
      { slug: "team/skills", title: "Skills" },
    ],
  },
  {
    id: "work",
    label: "The day's work",
    host: "rune",
    about: "Every screen you use between good morning and good night.",
    pages: [
      { slug: "work/home", title: "Home and Inbox" },
      { slug: "work/chat", title: "Chat" },
      { slug: "work/tasks", title: "Tasks and workflow" },
      { slug: "work/automations", title: "Automations" },
      { slug: "work/code", title: "Code and pull requests" },
      { slug: "work/search", title: "Search and shortcuts" },
      { slug: "work/settings", title: "Settings and Git profiles" },
    ],
  },
  {
    id: "connect",
    label: "Connections",
    host: "echo",
    about: "Models, tools and what they cost.",
    pages: [
      { slug: "connect/providers", title: "Model providers" },
      { slug: "connect/integrations", title: "Integrations and MCP" },
      { slug: "connect/usage", title: "Usage and cost" },
    ],
  },
  {
    id: "safety",
    label: "Safety",
    host: "juno",
    about: "Who may do what, and where your data lives.",
    pages: [
      { slug: "safety/permissions", title: "Permissions and approvals" },
      { slug: "safety/tools", title: "Tools and the sandbox" },
      { slug: "safety/data", title: "Your data and secrets" },
    ],
  },
  {
    id: "inside",
    label: "Under the hood",
    host: "bolt",
    about: "Processes, contracts, runs and tests.",
    pages: [
      { slug: "inside/architecture", title: "Architecture" },
      { slug: "inside/core", title: "The Core" },
      { slug: "inside/runs", title: "Runs and recovery" },
      { slug: "inside/interface", title: "The interface" },
      { slug: "inside/testing", title: "Testing" },
    ],
  },
  {
    id: "contribute",
    label: "Contribute",
    host: "sage",
    about: "Set up, house rules, recipes and the vocabulary.",
    pages: [
      { slug: "contribute/setup", title: "Set up and commands" },
      { slug: "contribute/rules", title: "House rules" },
      { slug: "contribute/recipes", title: "Recipes" },
      { slug: "contribute/design-system", title: "Design system" },
      { slug: "contribute/glossary", title: "Glossary" },
    ],
  },
];

export const allPages: DocLink[] = sections.flatMap((section) => section.pages);

export const sectionOf = (slug: string): DocSection | undefined =>
  sections.find((section) => section.pages.some((page) => page.slug === slug));

export function neighbours(slug: string): { previous?: DocLink; next?: DocLink } {
  const i = allPages.findIndex((page) => page.slug === slug);
  return { previous: allPages[i - 1], next: i < 0 ? undefined : allPages[i + 1] };
}
