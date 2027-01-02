"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, CircleDashed, GitBranch, GitCommitHorizontal, GitPullRequest, Minus, Plus, Upload } from "lucide-react";
import { GitHubIcon } from "@/components/github-icon";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { focusLater } from "@/lib/focus-later";
import { Show, type Act } from "./show";
import { did } from "./store";
import "./review-desk.css";

export interface Token {
  text: string;
  color?: string;
}

export interface DeskFile {
  path: string;
  status: "modified" | "added" | "untracked";
  staged: boolean;
  added: number;
  removed: number;
  hunks: { header: string; lines: { kind: "context" | "add" | "del"; old: number | null; new: number | null; tokens: Token[] }[] }[];
}

interface Note {
  id: number;
  path: string;
  line: number;
  by: "juno" | "you";
  body: ReactNode;
  state: "open" | "sent" | "done";
}

const letters = { modified: "M", added: "A", untracked: "U" } as const;
const stages = ["commit", "push", "request", "open"] as const;
type Stage = (typeof stages)[number];

const code = (text: string) => <code>{text}</code>;

/**
 * A working copy of Koda's Changes screen on its own sample data: files to stage, a diff that takes
 * notes, and one button that walks from commit to pull request.
 */
export function ReviewDesk({
  branch,
  base,
  files,
  note,
  fix,
}: {
  branch: string;
  base: string;
  files: DeskFile[];
  note: { path: string; line: number };
  fix: { line: number; tokens: Token[] };
}) {
  const [selected, setSelected] = useState(files[0]!.path);
  const [staged, setStaged] = useState<ReadonlySet<string>>(new Set(files.filter((f) => f.staged).map((f) => f.path)));
  const [notes, setNotes] = useState<Note[]>([
    {
      id: 0,
      path: note.path,
      line: note.line,
      by: "juno",
      body: (
        <>
          The {code("i")} flag lets lowercase postcodes through ({code("k1a 0b1")}). Fine for validation, but
          normalize with {code("toUpperCase()")} before we store it, or the label printer chokes.
        </>
      ),
      state: "open",
    },
  ]);
  const [writing, setWriting] = useState<number>();
  const [message, setMessage] = useState("Accept Canadian postcodes at checkout");
  const [stage, setStage] = useState<Stage>("commit");
  const [fixed, setFixed] = useState(false);
  // Files that left with the commit, and whether the pull request's checks have come back.
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const file = files.find((f) => f.path === selected)!;
  const groups = [
    { name: "Staged changes", list: files.filter((f) => !gone.has(f.path) && staged.has(f.path)), on: true },
    { name: "Changes", list: files.filter((f) => !gone.has(f.path) && !staged.has(f.path)), on: false },
  ];

  const toggle = (path: string) => {
    setStaged((set) => {
      const next = new Set(set);
      if (!next.delete(path)) next.add(path);
      return next;
    });
    // The row moves to the other list; focus goes with it.
    focusLater(root.current, `[data-stage="${path}"]`);
  };

  const advance = (next: Stage) => {
    setStage(next);
    if (next === "push") {
      setGone(new Set(staged));
      const left = files.find((f) => !staged.has(f.path));
      if (left && staged.has(selected)) setSelected(left.path);
    }
    if (next === "open") {
      did({ requested: true });
      timers.current.push(setTimeout(() => setChecked(true), 2600));
      focusLater(root.current, ".desk-request");
    }
  };

  const again = () => {
    setStage("commit");
    setGone(new Set());
    setChecked(false);
    setSelected(files[0]!.path);
    did({ requested: false });
    focusLater(root.current, ".desk-commit .btn-primary");
  };

  const send = (id: number) => {
    const mark = (state: Note["state"]) => setNotes((list) => list.map((n) => (n.id === id ? { ...n, state } : n)));
    mark("sent");
    focusLater(root.current, `[data-reply="${id}"]`);
    timers.current.push(
      setTimeout(() => {
        mark("done");
        if (id === 0) setFixed(true);
      }, 1900),
    );
  };

  const write = (event: FormEvent<HTMLFormElement>, line: number) => {
    event.preventDefault();
    const body = String(new FormData(event.currentTarget).get("note") ?? "").trim();
    if (!body) return;
    const id = Date.now();
    setNotes((list) => [...list, { id, path: selected, line, by: "you", body, state: "open" }]);
    setWriting(undefined);
    send(id);
  };

  const buttons: Record<Stage, { label: string; icon: ReactNode; next?: Stage; off?: boolean }> = {
    commit: {
      label: staged.size ? `Commit ${staged.size} ${staged.size === 1 ? "file" : "files"}` : "Stage a file first",
      icon: <GitCommitHorizontal className="size-4" aria-hidden />,
      next: "push",
      off: !staged.size || !message.trim(),
    },
    push: { label: "Push", icon: <Upload className="size-4" aria-hidden />, next: "request" },
    request: { label: "Create pull request", icon: <GitPullRequest className="size-4" aria-hidden />, next: "open" },
    open: { label: "Pull request open", icon: <Check className="size-4" aria-hidden />, off: true },
  };
  const button = buttons[stage];

  /** Juno reads two files out loud and leaves the note for you to send. */
  const script = async (act: Act) => {
    await act.press('[data-file="AddressForm.tsx"]');
    await act.wait(700);
    await act.point('[data-line="23"]');
    act.say("The country picks the pattern. Good");
    await act.wait(2000);
    await act.press('[data-file="validators.ts"]');
    await act.wait(500);
    await act.point(`[data-line="${note.line}"]`);
    act.say("But lowercase gets through here");
    await act.wait(2000);
    await act.point("[data-send]");
    act.say("Send it, and Rune fixes the line");
    await act.wait(2800);
  };

  return (
    <Show who="juno" doing="reading the changes" script={script}>
    <div ref={root} className="desk mini">
      <p className="desk-branch">
        <GitBranch className="size-3.5" aria-hidden />
        <code>{branch}</code>
        <span>→ {base}</span>
        <span className="desk-hint max-sm:hidden">Pick a line to leave a note</span>
      </p>
      <div className="desk-side">
        <div className="desk-files">
          {stage === "open" ? (
            <div className="desk-request" tabIndex={-1} role="status">
              <GitPullRequest className="size-4 text-success" aria-hidden />
              <span>
                <b>{message}</b>
                <small>
                  #421 · opened by @maya-acme
                  <br />
                  {checked ? <Check className="inline size-3.5 text-success" aria-hidden /> : <CircleDashed className="inline size-3.5 text-warning" aria-hidden />}{" "}
                  {checked ? "4 checks passed" : "Checks running"}
                </small>
              </span>
            </div>
          ) : null}
          {gone.size && stage !== "open" ? (
            <p className="desk-last">
              <GitCommitHorizontal className="size-3.5" aria-hidden />
              <span>
                {message} <small>{gone.size} {gone.size === 1 ? "file" : "files"}{stage === "push" ? ", not pushed yet" : ", pushed"}</small>
              </span>
            </p>
          ) : null}
          {groups.filter((group) => group.list.length).map((group) => (
            <section key={group.name} aria-label={group.name}>
              <h3>
                {group.name} <span>{group.list.length}</span>
              </h3>
              <ul>
                {group.list.map((f) => {
                  const cut = f.path.lastIndexOf("/") + 1;
                  return (
                    <li key={f.path} data-on={f.path === selected}>
                      <button type="button" className="desk-file" data-file={f.path.slice(cut)} aria-pressed={f.path === selected} onClick={() => { setSelected(f.path); setWriting(undefined); }}>
                        <span className="truncate">{f.path.slice(cut)}</span>
                        <span className="desk-counts">
                          <span className="text-success">+{f.added}</span>
                          {f.removed ? <span className="text-danger"> −{f.removed}</span> : null}
                        </span>
                        <span className="desk-letter" data-status={f.status}>
                          {letters[f.status]}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="desk-stage"
                        data-stage={f.path}
                        disabled={stage !== "commit"}
                        aria-label={`${group.on ? "Unstage" : "Stage"} ${f.path.slice(cut)}`}
                        title={group.on ? "Unstage" : "Stage"}
                        onClick={() => toggle(f.path)}
                      >
                        {group.on ? <Minus className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <div className="desk-commit">
          <label className="sr-only" htmlFor="commit-message">
            Commit message
          </label>
          <textarea id="commit-message" rows={2} value={message} maxLength={120} readOnly={stage !== "commit"} onChange={(event) => setMessage(event.target.value)} placeholder="Commit message" />
          <p className="desk-identity">
            <GitHubIcon className="size-3.5 shrink-0" />
            {stage === "commit" || stage === "push" ? "Committing as Maya Costa · Signed" : "Opening as @maya-acme"}
          </p>
          <button type="button" className="btn btn-sm btn-primary w-full" disabled={button.off} onClick={() => button.next && advance(button.next)}>
            {button.icon}
            {button.label}
          </button>
          <ol className="desk-steps" aria-label="Progress">
            {stages.map((s, i) => (
              <li key={s} data-done={i < stages.indexOf(stage) || stage === "open"} aria-current={s === stage ? "step" : undefined}>
                <span className="sr-only">{s}</span>
              </li>
            ))}
          </ol>
          {stage === "open" ? (
            <button type="button" className="link text-[13px]" onClick={again}>
              Do it again
            </button>
          ) : null}
        </div>
      </div>

      <div className="desk-diff">
        <p className="desk-path">
          <code>
            {file.path.slice(0, file.path.lastIndexOf("/") + 1)}
            <b>{file.path.slice(file.path.lastIndexOf("/") + 1)}</b>
          </code>
        </p>
        <div className="desk-code" tabIndex={0} role="group" aria-label={`Diff of ${file.path}`}>
          {file.hunks.map((hunk) => (
            <div key={hunk.header}>
              <p className="desk-hunk">{hunk.header}</p>
              {hunk.lines.map((line, i) => {
                const swapped = fixed && file.path === note.path && line.new === fix.line && line.kind === "add";
                const tokens = swapped ? fix.tokens : line.tokens;
                const here = line.new === null ? [] : notes.filter((n) => n.path === file.path && n.line === line.new);
                return (
                  <Fragment key={i}>
                    <div
                      className={cn("desk-line", swapped && "desk-line-new")}
                      data-kind={line.kind}
                      data-line={line.new ?? undefined}
                      onClick={() => line.new !== null && window.matchMedia("(hover: none)").matches && setWriting(line.new)}
                    >
                      <span className="desk-number">{line.old}</span>
                      <span className="desk-number">{line.new}</span>
                      {line.new !== null ? (
                        <button type="button" className="desk-add" aria-label={`Leave a note on line ${line.new}`} onClick={() => setWriting(line.new!)}>
                          <Plus className="size-3" strokeWidth={3} aria-hidden />
                        </button>
                      ) : null}
                      <span className="desk-sign" aria-hidden>
                        {line.kind === "add" ? "+" : line.kind === "del" ? "−" : ""}
                      </span>
                      <code>
                        {tokens.map((token, k) => (
                          <span key={k} style={{ color: token.color }}>
                            {token.text}
                          </span>
                        ))}
                      </code>
                    </div>
                    {here.map((n) => (
                      <div key={n.id} className="desk-note">
                        {n.by === "juno" ? <Mascot spec={agent("juno").spec} size={38} mood={n.state === "done" ? "success" : "idle"} extras={false} /> : <span className="desk-you">MC</span>}
                        <div className="min-w-0 flex-1">
                          <p className="desk-by">
                            <b>{n.by === "juno" ? "Juno" : "You"}</b> {n.by === "juno" ? "Reviewer" : "on this line"}
                          </p>
                          <p>{n.body}</p>
                          {n.state === "open" ? (
                            <button type="button" className="btn btn-sm btn-quiet mt-3" data-send onClick={() => send(n.id)}>
                              <Mascot spec={agent("rune").spec} size={22} animated={false} />
                              Send to Rune
                            </button>
                          ) : (
                            <p className="desk-reply" role="status" tabIndex={-1} data-reply={n.id}>
                              <Mascot spec={agent("rune").spec} size={38} mood={n.state === "sent" ? "working" : "success"} extras={false} />
                              <span>
                                <b>Rune</b>{" "}
                                {n.state === "sent"
                                  ? "is on it"
                                  : n.id === 0
                                    ? "Done. Postcodes are upper case before they are stored, a few lines below."
                                    : "Got it. I will change that and ping you on this line."}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    {writing !== undefined && writing === line.new ? (
                      <form className="desk-note" onSubmit={(event) => write(event, line.new!)}>
                        <span className="desk-you">MC</span>
                        <div className="min-w-0 flex-1">
                          <label className="sr-only" htmlFor="desk-note">
                            Note for line {line.new}
                          </label>
                          <textarea id="desk-note" name="note" rows={2} maxLength={240} autoFocus placeholder="What should Rune change here?" />
                          <span className="mt-2 flex gap-5">
                            <button type="submit" className="btn btn-sm btn-primary">
                              Send to Rune
                            </button>
                            <button type="button" className="btn btn-sm btn-quiet" onClick={() => setWriting(undefined)}>
                              Cancel
                            </button>
                          </span>
                        </div>
                      </form>
                    ) : null}
                  </Fragment>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
    </Show>
  );
}
