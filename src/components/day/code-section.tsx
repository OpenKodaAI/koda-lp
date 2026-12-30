import { ArrowUpRight } from "lucide-react";
import { codeToTokensBase, type BundledLanguage } from "shiki";
import changes from "@/koda/sample-changes.json";
import { liveHref } from "@/koda/site";
import { ReviewDesk, type DeskFile, type Token } from "./review-desk";
import { Section } from "./section";

const THEME = "github-light-high-contrast";
/** What Rune changes when Juno's note is sent back. */
const FIX = "  postalCode: z.string().trim().toUpperCase(),";

const paint = async (code: string, lang: string): Promise<Token[][]> =>
  (await codeToTokensBase(code, { lang: lang as BundledLanguage, theme: THEME })).map((line) =>
    line.map((token) => ({ text: token.content, color: token.color })),
  );

/** Highlights the sample worktree's diffs at build time; the desk itself runs in the browser. */
async function deskFiles(): Promise<DeskFile[]> {
  return Promise.all(
    changes.files.map(async (file) => {
      const lines = file.hunks.flatMap((hunk) => hunk.lines);
      const painted = await paint(lines.map((line) => line.text).join("\n"), file.language);
      let i = 0;
      return {
        path: file.path,
        status: file.status as DeskFile["status"],
        staged: file.staged,
        added: file.added,
        removed: file.removed,
        hunks: file.hunks.map((hunk) => ({
          header: hunk.header,
          lines: hunk.lines.map((line) => ({
            kind: line.kind as "context" | "add" | "del",
            old: line.old,
            new: line.new,
            tokens: painted[i++] ?? [],
          })),
        })),
      };
    }),
  );
}

export async function CodeSection() {
  const [files, fix] = await Promise.all([deskFiles(), paint(FIX, "typescript")]);
  return (
    <Section
      id="code"
      title="Nothing ships unread"
      intro={
        <p>
          Agents work on their own branches and leave the changes for you. Read the diff, send a note back,
          stage what you like, then walk the big button from commit to pull request.
        </p>
      }
    >
      <ReviewDesk
        branch={changes.branch}
        base={changes.base}
        files={files}
        note={{ path: changes.note.path, line: changes.note.line }}
        fix={{ line: 20, tokens: fix[0] ?? [] }}
      />
      <p className="mt-5 flex flex-wrap justify-between gap-x-8 gap-y-2 text-[15px] text-fg-muted">
        <span>Every project commits under its own Git profile, so client work never carries your personal email.</span>
        <a className="link inline-flex items-center gap-1" href={liveHref("/code/acme-web/changes/wt-checkout", "light")} target="_blank" rel="noopener">
          Open the real screen <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </p>
    </Section>
  );
}
