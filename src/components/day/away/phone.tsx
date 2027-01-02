"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ArrowUpRight, ChevronRight, CircleHelp, Ellipsis, Hand, House, Inbox, ListChecks, MessagesSquare, type LucideIcon } from "lucide-react";
import { StateGlyph, type StateKind } from "@/components/state-glyph";
import { Mascot } from "@/koda/mascots/Mascot";
import type { AgentMood } from "@/koda/mascots/types";
import { liveHref } from "@/koda/site";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";

export type Tab = "home" | "chats" | "inbox" | "tasks" | "more";

export interface Said {
  key: number;
  from: "you" | string;
  text: string;
}

/** News that came down the line: who it is from and what it says. */
export interface News {
  key: number;
  who: string;
  text: string;
}

const places: [id: Tab, label: string, icon: LucideIcon][] = [
  ["home", "Home", House],
  ["chats", "Chats", MessagesSquare],
  ["inbox", "Inbox", Inbox],
  ["tasks", "Tasks", ListChecks],
  ["more", "More", Ellipsis],
];

const faces: [id: string, mood: AgentMood, state?: string, tone?: string][] = [
  ["rune", "waiting", "Needs you", "text-warning"],
  ["juno", "working"],
  ["bolt", "working"],
  ["pixel", "success", "Done", "text-success"],
];

const tasks: [state: StateKind, hue: number, title: string, who: string][] = [
  ["needs-you", 80, "Run the address migration", "rune"],
  ["in-progress", 75, "Pay button ignores first tap", "rune"],
  ["in-review", 245, "Address autocomplete", "juno"],
  ["in-review", 245, "Tax rules for Portugal", "juno"],
  ["planned", 0, "Draft the announcement", "sage"],
];

const more: [label: string, route: string][] = [
  ["Automations", "/automations"],
  ["Agents", "/agents"],
  ["Reports", "/reports"],
  ["Settings", "/settings"],
];

/**
 * Koda as a phone shows it: one bar with five places at the thumb, lists instead of boards, and what needs
 * you on top. Small, and it works: what you press here is what the desk at the office does.
 */
export function Pocket({
  tab,
  onTab,
  said,
  typing,
  open,
  news,
  toast,
  digits,
  matched,
  lost,
  onAnswer,
  onSay,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  said: Said[];
  /** Somebody at the desk is writing back. */
  typing?: string;
  /** Rune's question still has no answer. */
  open: boolean;
  news: News[];
  toast?: News;
  /** Six digits to compare, while the phone is being paired. */
  digits?: string;
  matched: boolean;
  /** The computer does not answer. */
  lost: boolean;
  onAnswer: (yes: boolean) => void;
  onSay: (text: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [said.length, typing, open]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("say") as HTMLInputElement;
    const text = field.value.trim();
    if (!text || lost) return;
    field.value = "";
    onSay(text);
  };

  const question = (
    <div className="pocket-ask">
      <p>
        <CircleHelp className="size-3.5 text-warning-mark" aria-hidden />
        <span className="text-warning">Rune needs you</span>
      </p>
      <b>Run the address migration on staging?</b>
      <code>pnpm db:migrate --env staging</code>
      <span>
        <button type="button" onClick={() => onAnswer(false)} disabled={lost}>
          Not now
        </button>
        <button type="button" data-yes onClick={() => onAnswer(true)} disabled={lost}>
          Approve
        </button>
      </span>
    </div>
  );

  return (
    <div className="pocket" data-theme="dark" role="group" aria-label="Koda on your phone, a working sample">
      <div className="pocket-glass">
        <p className="pocket-top" aria-hidden>
          <span className="clock-now tabular">
            17:40
          </span>
          <span className="pocket-island" />
          <span className="pocket-battery">
            <i />
          </span>
        </p>

        <div className="pocket-page" key={tab}>
          {tab === "home" ? (
            <>
              <h3 className="pocket-hello">Good evening, Maya</h3>
              <button type="button" className="pocket-line" onClick={() => onTab("chats")}>
                <Mascot spec={agent("nova").spec} size={30} animated={false} extras={false} />
                Ask Nova anything
              </button>
              <ul className="pocket-faces">
                {faces.map(([id, mood, state, tone]) => {
                  const asks = id === "rune";
                  return (
                    <li key={id}>
                      <Mascot spec={agent(id).spec} mood={asks && !open ? "success" : mood} size={50} />
                      {agent(id).name}
                      <span className={asks && !open ? "text-success" : tone}>{asks && !open ? "Done" : state}</span>
                    </li>
                  );
                })}
              </ul>
              <h4>Tasks</h4>
              <TaskList open={open} onPress={() => onTab("chats")} count={4} />
            </>
          ) : null}

          {tab === "chats" ? (
            <>
              <p className="pocket-head">
                <Mascot spec={agent("rune").spec} mood={open ? "waiting" : "idle"} size={34} />
                <span>
                  <b>Rune</b>
                  Builder
                </span>
              </p>
              <div ref={scroller} className="pocket-talk" role="log" aria-label="Conversation with Rune">
                {said.map((line) =>
                  line.from === "you" ? (
                    <p key={line.key} className="pocket-mine">
                      {line.text}
                    </p>
                  ) : (
                    <p key={line.key}>
                      {line.from === "rune" ? null : <small>{agent(line.from).name}</small>}
                      {line.text}
                    </p>
                  ),
                )}
                {typing ? (
                  <p className="pocket-typing" role="status" aria-label={`${agent(typing).name} is writing`}>
                    <i />
                    <i />
                    <i />
                  </p>
                ) : null}
              </div>
              {open ? question : (
                <div className="pocket-chips">
                  {["How is it going?", "Go home, Rune"].map((text) => (
                    <button key={text} type="button" disabled={lost || Boolean(typing)} onClick={() => onSay(text)}>
                      {text}
                    </button>
                  ))}
                </div>
              )}
              <form className="pocket-composer" onSubmit={submit}>
                <label htmlFor="pocket-say" className="sr-only">
                  Message Rune
                </label>
                <input id="pocket-say" name="say" autoComplete="off" maxLength={80} placeholder="Message Rune" disabled={lost} />
                <button type="submit" aria-label="Send" disabled={lost}>
                  <ArrowUp className="size-4" strokeWidth={2.25} aria-hidden />
                </button>
              </form>
            </>
          ) : null}

          {tab === "inbox" ? (
            <>
              <h3 className="pocket-title">
                Inbox <span>{news.length + Number(open) + 1}</span>
              </h3>
              <h4>Needs you</h4>
              <ul className="pocket-rows">
                {open ? (
                  <li>
                    <button type="button" onClick={() => onTab("chats")}>
                      <Mascot spec={agent("rune").spec} mood="waiting" size={36} />
                      <span>
                        <b>Run the address migration on staging?</b>
                        <small>
                          <Hand className="size-3 text-warning-mark" aria-hidden /> New columns for postcodes
                        </small>
                      </span>
                    </button>
                  </li>
                ) : null}
                <li className="pocket-row">
                  <Mascot spec={agent("nova").spec} size={36} animated={false} />
                  <span>
                    <b>Ship the pricing page on Friday?</b>
                    <small>
                      <Hand className="size-3 text-warning-mark" aria-hidden /> Everything is ready
                    </small>
                  </span>
                </li>
              </ul>
              {news.length ? <h4>New</h4> : null}
              <ul className="pocket-rows">
                {news.slice(-4).reverse().map((item) => (
                  <li key={item.key} className="pocket-row">
                    <Mascot spec={agent(item.who).spec} size={36} animated={false} />
                    <span>
                      <b>{agent(item.who).name}</b>
                      <small>{item.text}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {tab === "tasks" ? (
            <>
              <h3 className="pocket-title">
                Tasks <span>15</span>
              </h3>
              <TaskList open={open} onPress={() => onTab("chats")} count={5} />
            </>
          ) : null}

          {tab === "more" ? (
            <>
              <h3 className="pocket-title">More</h3>
              <ul className="pocket-rows pocket-more">
                {more.map(([label, route]) => (
                  <li key={route}>
                    <a href={liveHref(route, "dark")} target="_blank" rel="noopener">
                      {label}
                      <ChevronRight className="size-4 text-fg-muted" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
              <a className="pocket-real" href={liveHref("/home", "dark")} target="_blank" rel="noopener">
                Open the real one
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </>
          ) : null}
        </div>

        <nav className="pocket-bar" aria-label="Places in Koda">
          {places.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-current={id === tab ? "page" : undefined} data-place={id} onClick={() => onTab(id)}>
              {id === tab ? <motion.i layoutId="pocket-thumb" transition={{ type: "spring", stiffness: 520, damping: 42 }} style={{ borderRadius: 999 }} /> : null}
              <Icon className="size-[17px]" strokeWidth={1.75} aria-hidden />
              {label}
              {(id === "inbox" && (news.length || open)) || (id === "tasks" && open) ? <em data-tone={id === "tasks" ? "warning" : undefined} aria-hidden /> : null}
            </button>
          ))}
        </nav>

        <AnimatePresence>
          {toast && !digits ? (
            <motion.div
              key={toast.key}
              className="pocket-toast"
              role="status"
              initial={{ y: -90, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -70, opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            >
              <Mascot spec={agent(toast.who).spec} mood="speaking" size={38} extras={false} />
              <span>
                <b>{agent(toast.who).name}</b>
                {toast.text}
              </span>
            </motion.div>
          ) : null}
          {digits ? (
            <motion.div key="digits" className="pocket-digits" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>
              <p>{matched ? "That is you" : "The same on your computer?"}</p>
              <output className="tabular" data-matched={matched}>
                {digits.slice(0, 3)} {digits.slice(3)}
              </output>
            </motion.div>
          ) : null}
        </AnimatePresence>
        <p className={cn("pocket-lost", lost && "pocket-lost-on")} role="status">
          {lost ? "Reconnecting to Koda…" : ""}
        </p>
      </div>
    </div>
  );
}

function TaskList({ open, count, onPress }: { open: boolean; count: number; onPress: () => void }) {
  return (
    <ul className="pocket-tasks">
      {tasks.slice(0, count).map(([state, hue, title, who]) => {
        const row = (
          <>
            <StateGlyph kind={state === "needs-you" && !open ? "done" : state} hue={state === "needs-you" && !open ? 155 : hue || undefined} size={15} />
            <span>{title}</span>
            <Mascot spec={agent(who).spec} size={22} animated={false} extras={false} />
          </>
        );
        return (
          <li key={title}>
            {state === "needs-you" && open ? (
              <button type="button" onClick={onPress}>
                {row}
              </button>
            ) : (
              row
            )}
          </li>
        );
      })}
    </ul>
  );
}
