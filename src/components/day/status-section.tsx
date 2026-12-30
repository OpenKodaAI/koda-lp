import Link from "next/link";
import { StateGlyph, type StateKind } from "@/components/state-glyph";
import { kodaSource, repoFile } from "@/koda/site";
import { Section } from "./section";

const columns: { title: string; kind: StateKind; hue?: number; note: string; items: string[] }[] = [
  {
    title: "Works today",
    kind: "done",
    hue: 155,
    note: "In the browser build, on sample data",
    items: [
      "Every screen: home, chat, agents, tasks, automations, code, reports, settings",
      "Dark and light themes, English and Brazilian Portuguese",
      "Accessibility checks on every route in CI",
      "In the desktop build, on real data: agents, direct messages, search, settings, model providers and an encrypted vault for keys",
    ],
  },
  {
    title: "Being built",
    kind: "in-progress",
    hue: 85,
    note: "Milestone 3, the engine",
    items: [
      "Runs that stream, pause, resume and survive a crash",
      "File, shell and web tools behind permissions and approvals",
      "A sandbox for shell commands and a kill switch",
      "Long conversations with real models, tested with real keys",
    ],
  },
  {
    title: "Next",
    kind: "planned",
    note: "Milestones 4 to 11",
    items: [
      "Memory, skills and knowledge",
      "Integrations and MCP servers",
      "Real Git, pull requests and pipelines",
      "Tasks, channels and automations on the engine",
      "Computer use, remote access, signed installers",
    ],
  },
];

export function StatusSection() {
  return (
    <Section
      id="status"
      head="stack"
      title="What is real, as of tonight"
      intro={
        <p>
          Koda is early and says so. The interface is finished; the Core that runs agents is being
          built behind it, milestone by milestone, in the open.
        </p>
      }
    >
      <div className="status-columns">
        {columns.map((column) => (
          <section key={column.title} aria-label={column.title}>
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <StateGlyph kind={column.kind} hue={column.hue} size={18} />
              {column.title}
            </h3>
            <p className="mt-1 text-sm text-fg-muted">{column.note}</p>
            <ul className="mt-5">
              {column.items.map((item) => (
                <li key={item} className="border-t border-line py-3 leading-snug text-fg-secondary">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-10 max-w-[44em] text-fg-muted">
        Checked against{" "}
        <a className="link" href={kodaSource.url}>
          koda@{kodaSource.short}
        </a>{" "}
        ({kodaSource.date}). The details are in <Link className="link" href="/docs/start/status">What works today</Link> and the{" "}
        <a className="link" href={repoFile("README.md#roadmap")}>
          roadmap
        </a>
        .
      </p>
      <p className="promise">
        No account and no Koda server. Your data is one SQLite file and a few folders on your machine,
        your keys sit in an encrypted vault, and the code is MIT.
      </p>
    </Section>
  );
}
