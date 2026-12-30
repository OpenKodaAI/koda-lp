import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { GitHubIcon } from "@/components/github-icon";
import { REPO_URL } from "@/koda/site";
import { Section } from "./section";

const steps: [string, string][] = [
  [`git clone ${REPO_URL}`, "Get the code"],
  ["cd koda && pnpm install", "Node 22 or newer, pnpm 10 or newer"],
  ["pnpm dev:web", "In the browser, the fastest way to look around"],
  ["pnpm dev", "Or as a desktop app, with the real Core"],
];

export function RunSection() {
  return (
    <Section
      id="run"
      head="stack"
      title="Four commands before bed"
      intro={
        <p>
          There are no installers yet, so Koda runs from source. If you would like to help, open the
          design system gallery at <code className="text-[0.9em]">#/_ds</code> and look around.
        </p>
      }
    >
      <ol className="commands">
        {steps.map(([command, note]) => (
          <li key={command}>
            <code>{command}</code>
            <span className="commands-note">{note}</span>
            <CopyButton text={command} />
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap gap-3">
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
        <p>Good night.</p>
        <p>
          Koda is MIT licensed. Product names and logos in the app belong to their owners. The Kodas
          are original to the project.
        </p>
      </footer>
    </Section>
  );
}
