import { ArrowUpRight } from "lucide-react";
import { Screen } from "@/components/screen";
import { liveHref } from "@/koda/site";
import { Mention } from "./mention";
import { Section } from "./section";

export function CodeSection() {
  return (
    <Section
      id="code"
      title="Nothing ships unread"
      intro={
        <p>
          Agents change files on their own worktrees. You read the diff, comment on a line, stage what
          you like and open the pull request, all in the same window.
        </p>
      }
    >
      <figure className="mt-12">
        <a href={liveHref("/code/acme-web/changes/wt-checkout", "light")} target="_blank" rel="noopener" className="screen-link">
          <Screen name="changes" theme="light" alt="The Changes screen: staged files on the left, a diff of validators.ts with a comment from Juno in the middle, the worktree and its pull request on the right" />
          <span className="screen-open">
            Open this screen <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </a>
      </figure>
      <dl className="facts">
        <div>
          <dt>The right name on the work</dt>
          <dd>Each project commits with its own Git profile, so a client repo never gets your personal email.</dd>
        </div>
        <div>
          <dt>Notes that get answered</dt>
          <dd>
            Leave a note on a line and send it to the agent. That comment above is <Mention id="juno" />{" "}
            catching a lowercase postcode.
          </dd>
        </div>
        <div>
          <dt>Red checks go back</dt>
          <dd>
            Open a failing pipeline, read the log, and hand it to <Mention id="rune" /> to fix or{" "}
            <Mention id="bolt" /> to explain.
          </dd>
        </div>
      </dl>
    </Section>
  );
}
