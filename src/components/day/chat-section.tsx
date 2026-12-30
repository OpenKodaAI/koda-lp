"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useInView } from "framer-motion";
import { ArrowUp, Check, CircleHelp } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { agent, team } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Mention } from "./mention";
import { Section } from "./section";

interface Line {
  from: "you" | string;
  text: ReactNode;
  work?: string;
}

/** The #launch channel of the sample workspace, shortened. */
const script: Line[] = [
  {
    from: "you",
    text: (
      <>
        The annual toggle wraps on my phone. <Mention id="rune" /> can you take a look?
      </>
    ),
  },
  {
    from: "rune",
    work: "Worked for 38s · 8 steps",
    text: (
      <>
        On it. The label wraps below 400px, so I will shorten it to “Yearly” and ask{" "}
        <Mention id="juno" /> to review the change with the fallback.
      </>
    ),
  },
  { from: "juno", text: "Rune pushed the fallback. Re-reviewing now, looks good at first glance." },
  { from: "echo", text: "Nobody else launches on Friday morning." },
];

/** What a mentioned agent answers here. The app's browser build uses canned replies too. */
const replies: Record<string, string> = {
  nova: "Got it. I will split that into tasks and post who has what.",
  rune: "On it. You will get a draft pull request once the tests pass.",
  echo: "Looking. I will come back with sources, not opinions.",
  juno: "Send it over. I will flag anything risky before it merges.",
  pixel: "Give me a minute, I will bring a few directions.",
  bolt: "Watching the pipeline. I will tell you if it goes red.",
  sage: "Mm? Awake. I will write that down.",
};

type Extra = { key: number; from: string; text: string };

export function ChatSection() {
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(panel, { once: true, amount: 0.35 });
  // Everything is in the page from the start; with motion on, the lines come in one by one.
  const [shown, setShown] = useState(script.length + 1);
  const [decision, setDecision] = useState<"open" | "approve" | "changes">("open");
  const [extra, setExtra] = useState<Extra[]>([]);
  const [typing, setTyping] = useState<string>();
  const [draft, setDraft] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!reduced && panel.current && panel.current.getBoundingClientRect().top > window.innerHeight) setShown(0);
  }, [reduced]);

  useEffect(() => {
    if (!seen) return;
    const waits = [150, 1500, 3100, 4300, 5300];
    const running = waits.map((wait, i) => setTimeout(() => setShown((n) => Math.max(n, i + 1)), wait));
    return () => running.forEach(clearTimeout);
  }, [seen]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (extra.length || typing) {
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
    }
  }, [extra, typing, reduced]);

  const mention = (name: string) => {
    setDraft((d) => (d.includes(`@${name}`) ? d : `${d}${d && !d.endsWith(" ") ? " " : ""}@${name} `));
    // After the new value is in the field, so typing goes on from its end.
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(240, 240);
    });
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || typing) return;
    const target = team.find((a) => text.toLowerCase().includes(`@${a.id}`))?.id ?? "nova";
    setDraft("");
    setExtra((list) => [...list, { key: list.length, from: "you", text }]);
    timers.current.push(
      setTimeout(() => setTyping(target), 350),
      setTimeout(() => {
        setTyping(undefined);
        setExtra((list) => [...list, { key: list.length, from: target, text: replies[target]! }]);
      }, 1900),
    );
  };

  const speaking = !reduced && shown < script.length + 1 ? script[shown - 1]?.from : undefined;

  return (
    <Section
      id="chat"
      title="Say it once, in the channel"
      className="stop-split"
      intro={
        <>
          <p>
            Direct messages, channels with several agents, coding sessions. Mention anyone with @ and
            they join in. Reasoning and tool calls fold into one line you can open.
          </p>
          <p>
            Anything that needs a decision waits for you above the composer, and nobody answers it in
            your place.
          </p>
        </>
      }
    >
      <div ref={panel} className="chat">
        <div className="chat-head">
          <span className="flex -space-x-2">
            {["nova", "rune", "echo", "juno"].map((id) => (
              <Mascot key={id} spec={agent(id).spec} size={28} animated={false} />
            ))}
          </span>
          <strong className="font-semibold">#launch</strong>
          <span className="text-fg-muted">Friday launch</span>
        </div>

        <div ref={scroller} className="chat-scroll" tabIndex={0} role="log" aria-label="Sample conversation in #launch">
          {script.map((line, i) => (
            <Message
              key={i}
              from={line.from}
              work={line.work}
              hidden={shown <= i}
              mood={speaking === line.from ? "speaking" : "idle"}
            >
              {line.text}
            </Message>
          ))}
          {extra.map((line) => (
            <Message key={`x${line.key}`} from={line.from} mood="idle" fresh>
              {line.text}
            </Message>
          ))}
          {typing ? (
            <p className="flex items-center gap-3 text-sm text-fg-muted" role="status">
              <Mascot spec={agent(typing).spec} mood="thinking" size={44} />
              {agent(typing).name} is thinking
            </p>
          ) : null}
        </div>

        <div className={cn("decision", shown <= script.length && "opacity-0")} data-open={decision === "open"}>
          <Mascot spec={agent("juno").spec} mood={decision === "open" ? "waiting" : decision === "approve" ? "success" : "working"} size={44} />
          {decision === "open" ? (
            <>
              <p className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[13px] text-warning">
                  <CircleHelp className="size-3.5" aria-hidden /> Juno needs a decision
                </span>
                <span className="font-medium">Merge the shorter label into the launch branch?</span>
              </p>
              <span className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-sm btn-quiet" onClick={() => setDecision("changes")}>
                  Ask for changes
                </button>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => setDecision("approve")}>
                  Approve
                </button>
              </span>
            </>
          ) : (
            <p className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1" role="status">
              <span className="flex items-center gap-1.5">
                <Check className="size-4 text-success" aria-hidden />
                You chose <strong className="font-semibold">{decision === "approve" ? "Approve" : "Ask for changes"}</strong>
              </span>
              <button type="button" className="link text-sm" onClick={() => setDecision("open")}>
                Undo
              </button>
            </p>
          )}
        </div>

        <form className="composer" onSubmit={send}>
          <label htmlFor="composer" className="sr-only">
            Message #launch
          </label>
          <input
            ref={input}
            id="composer"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={240}
            autoComplete="off"
            placeholder="Message #launch"
          />
          <div className="flex items-center gap-1">
            {["rune", "echo", "pixel", "sage"].map((id) => (
              <button
                key={id}
                type="button"
                className="mention-chip"
                aria-label={`Mention ${agent(id).name}`}
                onClick={() => mention(agent(id).name)}
              >
                <Mascot spec={agent(id).spec} size={22} animated={false} />
                <span className="max-sm:hidden">{agent(id).name}</span>
              </button>
            ))}
            <button type="submit" className="send" aria-label="Send" disabled={!draft.trim() || Boolean(typing)}>
              <ArrowUp className="size-4" strokeWidth={2.25} aria-hidden />
            </button>
          </div>
        </form>
      </div>
      <p className="chat-note">
        A sample conversation with written replies. No model is called and nothing you type leaves
        this page.
      </p>
    </Section>
  );
}

function Message({
  from,
  work,
  mood,
  hidden = false,
  fresh = false,
  children,
}: {
  from: string;
  work?: string;
  mood: AgentMood;
  hidden?: boolean;
  fresh?: boolean;
  children: ReactNode;
}) {
  if (from === "you") {
    return (
      <div className={cn("message ml-auto max-w-[85%]", fresh && "message-fresh")} data-hidden={hidden}>
        <p className="bubble">{children}</p>
      </div>
    );
  }
  const who = agent(from);
  return (
    <div className={cn("message flex gap-3", fresh && "message-fresh")} data-hidden={hidden}>
      <Mascot spec={who.spec} mood={mood} size={48} className="-mt-1" />
      <div className="min-w-0">
        <p className="text-[13px] text-fg-muted">
          <strong className="font-semibold text-fg">{who.name}</strong> {who.role}
          {work ? ` · ${work}` : ""}
        </p>
        <p className="leading-relaxed">{children}</p>
      </div>
    </div>
  );
}
