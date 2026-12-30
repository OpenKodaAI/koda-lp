"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Lightbulb, Maximize2, Play } from "lucide-react";
import { Screen } from "@/components/screen";
import { liveHref } from "@/koda/site";
import { cn } from "@/lib/cn";
import { focusLater } from "@/lib/focus-later";
import { Section } from "./section";

/** The screens, each with something worth doing there. */
const screens = [
  ["Home", "/home", "Open the EU promo banner task. Two versions are ready and it waits for your pick."],
  ["Chat", "/chat/dm-rune", "Scroll up: every kind of answer is in here, from charts to checklists. Then type / in the box."],
  ["Agents", "/agents", "Open Pixel and try on another hat. The change shows up everywhere."],
  ["Tasks", "/tasks", "Drag a card to another column, then open Workflow to see the rules behind it."],
  ["Automations", "/automations", "Open the morning digest and change the hour it runs."],
  ["Code", "/code/acme-web/pulls/412", "Open Files changed, answer Juno’s comment, then ask for another review."],
  ["Reports", "/reports", "Switch to Agents and find out who spends the most."],
] as const;

/** Koda's own browser build, embedded. On a computer it starts when you get to it; on a phone, when you ask. */
export function LiveSection() {
  const [route, setRoute] = useState<string>("/home");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [lang, setLang] = useState<"en" | "pt-BR">("en");
  const [running, setRunning] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const here = useInView(view, { amount: 0.45 });
  useEffect(() => {
    if (!here || running) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || !window.matchMedia("(pointer: fine) and (min-width: 961px)").matches) return;
    const timer = setTimeout(() => setRunning(true), 1400);
    return () => clearTimeout(timer);
  }, [here, running]);
  const hint = screens.find(([, path]) => path === route)![2];
  const src = liveHref(route, theme, lang);

  return (
    <Section
      id="live"
      title="Go on, touch everything"
      intro={
        <p>
          This is Koda itself, open in your browser with the sample team inside: 1 MB, no account, no
          requests to anyone. Approve things, drag cards, break the launch.
        </p>
      }
    >
      <div className="live">
        <div className="live-bar">
          <div className="flex min-w-0 gap-1 overflow-x-auto" role="group" aria-label="Screens">
            {screens.map(([name, path]) => (
              <button
                key={path}
                type="button"
                className="tab"
                aria-pressed={route === path}
                data-on={route === path}
                onClick={() => {
                  setRoute(path);
                  setRunning(true);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" className="tab" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}>
              {theme === "dark" ? "Light theme" : "Dark theme"}
            </button>
            <button type="button" className="tab" lang={lang === "en" ? "pt-BR" : "en"} onClick={() => setLang((l) => (l === "en" ? "pt-BR" : "en"))}>
              {lang === "en" ? "Português" : "English"}
            </button>
            <a href={src} target="_blank" rel="noopener" className="tab" aria-label="Open the app in its own tab">
              <Maximize2 className="size-4" aria-hidden />
            </a>
          </div>
        </div>
        <div ref={view} className="live-view">
          {running ? (
            <iframe key={src} src={src} title="Koda, with the sample team" />
          ) : (
            <button type="button" className="live-start" onClick={() => { setRunning(true); focusLater(view.current, "iframe"); }}>
              <Screen name="home" theme="dark" alt="Koda's Home late at night: the team on the left, tasks and Git on the right" />
              <span className={cn("btn btn-primary live-play")}>
                <Play className="size-4" fill="currentColor" aria-hidden />
                Start Koda
              </span>
            </button>
          )}
        </div>
      </div>
      <p key={route} className="live-hint">
        <Lightbulb className="size-4 shrink-0 text-warning" strokeWidth={1.75} aria-hidden />
        <span>
          <b>Try this.</b> {hint}
        </span>
      </p>
      <p className="live-small">
        Koda is a desktop app and needs a wide window. On a phone, look around here and{" "}
        <a className="link" href={src} target="_blank" rel="noopener">
          open the app anyway
        </a>{" "}
        if you are curious.
      </p>
    </Section>
  );
}
