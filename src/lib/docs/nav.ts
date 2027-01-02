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
    about: "What Koda is, how to run it and a tour of a working day.",
    pages: [
      { slug: "start/what-is-koda", title: "What Koda is" },
      { slug: "start/run", title: "Run it" },
      { slug: "start/first-run", title: "The first two minutes" },
      { slug: "start/tour", title: "A ten-minute tour" },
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
      { slug: "team/memory", title: "Memory" },
      { slug: "team/knowledge", title: "Knowledge" },
      { slug: "team/skills", title: "Skills" },
      { slug: "team/files", title: "Files and artifacts" },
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
      { slug: "work/channels", title: "Channels and teamwork" },
      { slug: "work/tasks", title: "Tasks" },
      { slug: "work/workflow", title: "Workflow and task sources" },
      { slug: "work/automations", title: "Automations" },
      { slug: "work/code", title: "Code and pull requests" },
      { slug: "work/terminals", title: "Terminals and agent CLIs" },
      { slug: "work/computer-use", title: "A browser and a screen" },
      { slug: "work/search", title: "Search" },
      { slug: "work/settings", title: "Settings" },
    ],
  },
  {
    id: "remote",
    label: "Away from your desk",
    host: "bolt",
    about: "Koda on your phone, and agents on your other computers.",
    pages: [
      { slug: "remote/phone", title: "Koda on your phone" },
      { slug: "remote/reach", title: "Ways to reach your computer" },
      { slug: "remote/relay", title: "Run your own relay" },
      { slug: "remote/hosts", title: "Computers over SSH" },
      { slug: "remote/host-service", title: "Work that goes on without you" },
      { slug: "remote/protection", title: "How the connection is protected" },
    ],
  },
  {
    id: "connect",
    label: "Connections",
    host: "echo",
    about: "Models, services, messengers and what they cost.",
    pages: [
      { slug: "connect/providers", title: "Model providers" },
      { slug: "connect/integrations", title: "Integrations" },
      { slug: "connect/mcp", title: "MCP servers" },
      { slug: "connect/messengers", title: "Slack, Telegram and friends" },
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
      { slug: "safety/tools", title: "Tools" },
      { slug: "safety/sandbox", title: "The sandbox" },
      { slug: "safety/data", title: "Your data" },
      { slug: "safety/secrets", title: "Keys and the vault" },
    ],
  },
  {
    id: "care",
    label: "Look after it",
    host: "sage",
    about: "Installers, updates, backups and what to do when something is off.",
    pages: [
      { slug: "care/install", title: "Install and update" },
      { slug: "care/backup", title: "Back up and move" },
      { slug: "care/diagnostics", title: "Diagnostics and repair" },
      { slug: "care/troubleshooting", title: "Troubleshooting" },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    host: "echo",
    about: "Every shortcut, setting, event, limit and command, in tables.",
    pages: [
      { slug: "reference/shortcuts", title: "Keyboard shortcuts" },
      { slug: "reference/settings", title: "Every setting" },
      { slug: "reference/events", title: "Events, webhooks and variables" },
      { slug: "reference/integrations", title: "The integration catalogue" },
      { slug: "reference/tools", title: "Built-in tools" },
      { slug: "reference/limits", title: "Limits and defaults" },
      { slug: "reference/commands", title: "Commands and switches" },
      { slug: "reference/glossary", title: "Glossary" },
    ],
  },
  {
    id: "inside",
    label: "Under the hood",
    host: "bolt",
    about: "Processes, contracts, runs, storage and tests.",
    pages: [
      { slug: "inside/architecture", title: "Architecture" },
      { slug: "inside/core", title: "The Core" },
      { slug: "inside/contract", title: "The contract" },
      { slug: "inside/storage", title: "Storage" },
      { slug: "inside/runs", title: "Runs and recovery" },
      { slug: "inside/context", title: "Context and compaction" },
      { slug: "inside/guardrails", title: "The guardrail engine" },
      { slug: "inside/interface", title: "The interface" },
      { slug: "inside/testing", title: "Testing and performance" },
    ],
  },
  {
    id: "contribute",
    label: "Contribute",
    host: "rune",
    about: "Set up, house rules, recipes and how a release is made.",
    pages: [
      { slug: "contribute/setup", title: "Set up and commands" },
      { slug: "contribute/rules", title: "House rules" },
      { slug: "contribute/recipes", title: "Recipes" },
      { slug: "contribute/design-system", title: "Design system" },
      { slug: "contribute/specs", title: "Specs and decisions" },
      { slug: "contribute/release", title: "Packages and releases" },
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
