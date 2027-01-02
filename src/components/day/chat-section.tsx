"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useInView } from "framer-motion";
import { ArrowUp, AtSign, Check, ChevronRight, CircleHelp, FileText, FlaskConical, Lightbulb, Pencil, Search } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { agent, team, type TeamAgent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Mention } from "./mention";
import { focusLater } from "@/lib/focus-later";
import { blocks } from "./chat-blocks";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds, useTeammate } from "./store";

interface Line {
  from: "you" | string;
  text: ReactNode;
  work?: { title: string; steps: Step[] };
}

interface Step {
  icon: typeof FileText;
  verb: string;
  target: string;
  change?: string;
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
    work: {
      title: "Worked for 38s · 5 steps",
      steps: [
        { icon: Search, verb: "Searched", target: "annual toggle" },
        { icon: FileText, verb: "Read", target: "src/pricing/PlanToggle.tsx" },
        { icon: Lightbulb, verb: "Thought", target: "about the label below 400px" },
        { icon: Pencil, verb: "Edited", target: "src/pricing/PlanToggle.tsx", change: "+2 −2" },
        { icon: FlaskConical, verb: "Ran", target: "pnpm test pricing" },
      ],
    },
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

/** Draws "@Name" in plain text as the agent's token. */
function withMentions(text: string, people: TeamAgent[]): ReactNode {
  return text.split(/(@\w+)/).map((part, i) => {
    const who = part.startsWith("@") ? people.find((a) => a.name.toLowerCase() === part.slice(1).toLowerCase()) : undefined;
    return who ? <Mention key={i} who={who} /> : part;
  });
}

/** What a mentioned agent answers here. The app's browser build uses canned replies too. */
const replies: Record<string, string> = {
  nova: "Split in three.",
  rune: "Done, as a draft.",
  echo: "Nobody. Friday is free.",
  juno: "Good to merge, after one question.",
  pixel: "Four. Which one?",
  bolt: "Green, end to end.",
  sage: "Mm? It is all here.",
};

/** One press and it is sent: a way in for people who do not know what to say. */
const prompts = [
  { who: "echo", text: "Who else launches on Friday?" },
  { who: "pixel", text: "Make us a poster" },
  { who: "bolt", text: "Is main green?" },
];

type Extra = { key: number; from: string; text: string; rich?: boolean };

export function ChatSection() {
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(panel, { once: true, amount: 0.35 });
  // Everything is in the page from the start; with motion on, the lines come in one by one.
  const [shown, setShown] = useState(script.length + 1);
  const { label: decision } = useDeeds();
  const teammate = useTeammate();
  const decide = (label: "open" | "approve" | "changes") => {
    did({ label });
    focusLater(panel.current, label === "open" ? ".decision .btn-primary" : ".decision .link");
  };
  const [extra, setExtra] = useState<Extra[]>([]);
  const [typing, setTyping] = useState<string>();
  const [draft, setDraft] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    // Read the setting here: on the first pass the hook still holds the server's answer.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still && panel.current && panel.current.getBoundingClientRect().top > window.innerHeight) setShown(2);
  }, []);

  useEffect(() => {
    if (!seen) return;
    const waits = [500, 1100, 1700];
    const running = waits.map((wait, i) => setTimeout(() => setShown((n) => Math.max(n, i + 3)), wait));
    return () => running.forEach(clearTimeout);
  }, [seen]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (extra.length || typing || decision !== "open" || (shown > 0 && shown <= script.length)) {
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
    }
  }, [extra, typing, shown, decision, reduced]);

  // The team, and whoever the visitor made.
  const people = useMemo<TeamAgent[]>(
    () => (teammate ? [...team, { id: "yours", name: teammate.name, role: teammate.role || "New here", line: "", mood: "idle", spec: teammate.spec }] : team),
    [teammate],
  );
  // Typing "@" opens the list of agents, filtered by what follows it.
  const query = /(?:^|\s)@(\w*)$/.exec(draft)?.[1];
  const [closed, setClosed] = useState(false);
  const [active, setActive] = useState(0);
  const matches = useMemo(
    () => (query === undefined || closed ? [] : people.filter((a) => a.name.toLowerCase().startsWith(query.toLowerCase()))),
    [query, closed, people],
  );
  const complete = (name: string) => {
    setDraft((d) => d.replace(/@\w*$/, `@${name} `));
    setActive(0);
    input.current?.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (!matches.length) return;
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step) setActive((i) => (i + step + matches.length) % matches.length);
    else if (event.key === "Enter" || event.key === "Tab") complete(matches[active % matches.length]!.name);
    else if (event.key === "Escape") setClosed(true);
    else return;
    event.preventDefault();
  };

  const startMention = () => {
    setClosed(false);
    setDraft((d) => `${d}${d && !d.endsWith(" ") ? " " : ""}@`);
    // After the new value is in the field, so typing goes on from its end.
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(240, 240);
    });
  };

  // Nova types in this same box when showing how it works.
  const ghost = useRef(false);
  const post = (from: string, text: string) => {
    const target = people.find((a) => text.toLowerCase().includes(`@${a.name.toLowerCase()}`))?.id ?? "nova";
    setDraft("");
    setExtra((list) => [...list, { key: list.length, from, text }]);
    timers.current.push(
      setTimeout(() => setTyping(target), 350),
      setTimeout(() => {
        setTyping(undefined);
        setExtra((list) => [...list, { key: list.length, from: target, text: replies[target] ?? "First day, so I will ask a lot of questions. On it!", rich: true }]);
      }, 1900),
    );
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (text && !typing) post("you", text);
  };

  /** Nova asks two people two things. The decision above the box stays where it is. */
  const tour = async (act: Act) => {
    await act.wait(2600);
    for (const [name, rest] of [
      ["Pixel", "make us a poster"],
      ["Echo", "who else launches on Friday?"],
    ] as const) {
      ghost.current = true;
      await act.point("#composer");
      await act.type(`@${name.slice(0, 2)}`, setDraft);
      await act.wait(900);
      setDraft(`@${name} `);
      await act.type(rest, (text) => setDraft(`@${name} ${text}`));
      await act.point(".send");
      ghost.current = false;
      post("nova", `@${name} ${rest}`);
      act.rest();
      await act.wait(4600);
    }
    await act.point(".decision .btn-primary");
    act.say("Only you can press this");
    await act.wait(2600);
  };
  const onTake = () => {
    if (ghost.current) setDraft("");
    ghost.current = false;
  };

  // Who has the floor: the one thinking, else whoever wrote last.
  const lastWord = [...extra].reverse().find((line) => line.from !== "you")?.from;
  const talker = typing ?? lastWord ?? (shown > script.length ? "juno" : ([...script.slice(0, shown)].reverse().find((line) => line.from !== "you")?.from ?? "rune"));
  const talkerIs = people.find((a) => a.id === talker) ?? people[0]!;

  const speaking = !reduced && shown < script.length + 1 ? script[shown - 1]?.from : undefined;

  return (
    <Section
      id="chat"
      title="Say it once, in the channel"
      className="stop-split"
      beside={
        <span key={talkerIs.id} className="speaker" aria-hidden>
          <Mascot spec={talkerIs.spec} mood={typing ? "thinking" : !lastWord && decision === "open" && talker === "juno" ? "waiting" : "speaking"} size={330} />
        </span>
      }
    >
      <Show who="nova" doing="running the channel" script={tour} onTake={onTake}>
      <div ref={panel} className="chat mini">
        <div className="chat-head">
          <span className="flex -space-x-2">
            {["nova", "rune", "echo", "juno"].map((id) => (
              <Mascot key={id} spec={agent(id).spec} size={28} animated={false} />
            ))}
          </span>
          <strong className="font-semibold">#launch</strong>
          <span className="text-fg-muted">Friday launch</span>
        </div>

        <div className="mini-page chat-page">
        <div ref={scroller} className="chat-scroll" tabIndex={0} role="log" aria-label="Sample conversation in #launch">
          {script.slice(0, shown).map((line, i) => (
            <Message
              key={i}
              from={line.from}
              work={line.work}
              fresh={!reduced}
              mood={speaking === line.from ? "speaking" : "idle"}
            >
              {line.text}
            </Message>
          ))}
          {decision === "open" ? null : (
            <Message from="rune" mood="idle" fresh>
              {decision === "approve" ? "Merged. It fits on your phone now." : "Changing it. Back in a minute."}
            </Message>
          )}
          {extra.map((line) => (
            <Message key={`x${line.key}`} from={line.from} who={people.find((a) => a.id === line.from)} mood="idle" fresh>
              {withMentions(line.text, people)}
              {line.rich ? blocks[line.from] : null}
            </Message>
          ))}
          {typing ? (
            <p className="flex items-center gap-3 text-sm text-fg-muted" role="status">
              <Mascot spec={people.find((a) => a.id === typing)!.spec} mood="thinking" size={44} />
              {people.find((a) => a.id === typing)!.name} is thinking
            </p>
          ) : null}
        </div>

        <div className={cn("decision", shown <= script.length && "opacity-0")} data-open={decision === "open"}>
          <Mascot spec={agent("juno").spec} mood={decision === "open" ? "waiting" : decision === "approve" ? "success" : "working"} size={44} />
          {decision === "open" ? (
            <>
              <p className="min-w-0 flex-[1_1_12rem]">
                <span className="flex items-center gap-1.5 text-[13px] text-warning">
                  <CircleHelp className="size-3.5" aria-hidden /> Juno needs a decision
                </span>
                <span className="font-medium">Merge the shorter label into the launch branch?</span>
              </p>
              <span className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-sm btn-quiet" onClick={() => decide("changes")}>
                  Ask for changes
                </button>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => decide("approve")}>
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
              <button type="button" className="link text-sm" onClick={() => decide("open")}>
                Undo
              </button>
            </p>
          )}
        </div>

        <div className="prompts" aria-label="Things to ask" role="group">
          {prompts.map(({ who, text }) => (
            <button key={who} type="button" disabled={Boolean(typing)} onClick={() => post("you", `@${agent(who).name} ${text}`)}>
              <Mascot spec={agent(who).spec} size={34} animated={false} extras={false} />
              {text}
            </button>
          ))}
        </div>

        <form className="composer" onSubmit={send}>
          <label htmlFor="composer" className="sr-only">
            Message #launch
          </label>
          {matches.length ? (
            <ul id="mention-menu" role="listbox" aria-label="Agents" className="mention-menu">
              {matches.map((a, i) => (
                <li
                  key={a.id}
                  id={`mention-${a.id}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    complete(a.name);
                  }}
                >
                  <Mascot spec={a.spec} size={26} animated={false} />
                  <b>{a.name}</b>
                  <span>{a.role}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <input
            ref={input}
            id="composer"
            role="combobox"
            aria-expanded={matches.length > 0}
            aria-controls="mention-menu"
            aria-autocomplete="list"
            aria-activedescendant={matches.length ? `mention-${matches[active % matches.length]!.id}` : undefined}
            value={draft}
            onKeyDown={onKey}
            onChange={(event) => {
              setDraft(event.target.value);
              setClosed(false);
              setActive(0);
            }}
            maxLength={240}
            autoComplete="off"
            placeholder="Message, or @ for an agent"
          />
          <div className="flex items-center gap-1">
            <button type="button" className="mention-chip" aria-label="Mention an agent" onClick={() => startMention()}>
              <AtSign className="size-4" aria-hidden />
            </button>
            <button type="submit" className="send" aria-label="Send" disabled={!draft.trim() || Boolean(typing)}>
              <ArrowUp className="size-4" strokeWidth={2.25} aria-hidden />
            </button>
          </div>
        </form>
        </div>
      </div>
      </Show>
      <p className="chat-note">
        A sample. Nothing you type leaves this page.
      </p>
    </Section>
  );
}

function Message({
  from,
  work,
  mood,
  fresh = false,
  who = from === "you" ? undefined : agent(from),
  children,
}: {
  from: string;
  work?: Line["work"];
  mood: AgentMood;
  fresh?: boolean;
  who?: TeamAgent;
  children: ReactNode;
}) {
  if (!who) {
    return (
      <div className={cn("message ml-auto max-w-[85%]", fresh && "message-fresh")}>
        <p className="bubble">{children}</p>
      </div>
    );
  }
  return (
    <div className={cn("message flex gap-3", fresh && "message-fresh")}>
      <Mascot spec={who.spec} mood={mood} size={48} className="-mt-1" />
      <div className="min-w-0">
        <p className="text-[13px] text-fg-muted">
          <strong className="font-semibold text-fg">{who.name}</strong> {who.role}
        </p>
        {work ? (
          <details className="work">
            <summary>
              {work.title}
              <ChevronRight className="size-3.5" aria-hidden />
            </summary>
            <ol>
              {work.steps.map((step) => (
                <li key={step.verb + step.target}>
                  <step.icon className="size-3.5 text-fg-muted" strokeWidth={1.75} aria-hidden />
                  {step.verb} <code>{step.target}</code>
                  {step.change ? <span className="text-success">{step.change}</span> : null}
                </li>
              ))}
            </ol>
          </details>
        ) : null}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
