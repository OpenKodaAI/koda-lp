"use client";

import { useRef, useState } from "react";
import { Maximize2, Play } from "lucide-react";
import { Screen } from "@/components/screen";
import { liveHref } from "@/koda/site";
import { cn } from "@/lib/cn";
import { focusLater } from "@/lib/focus-later";
import { Section } from "./section";

const screens = [
  ["Home", "/home"],
  ["Chat", "/chat/dm-rune"],
  ["Agents", "/agents"],
  ["Tasks", "/tasks"],
  ["Automations", "/automations"],
  ["Code", "/code/acme-web/pulls/412"],
  ["Reports", "/reports"],
] as const;

/** Koda's own browser build, embedded. It loads only when someone starts it. */
export function LiveSection() {
  const [route, setRoute] = useState<string>("/home");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [lang, setLang] = useState<"en" | "pt-BR">("en");
  const [running, setRunning] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const src = liveHref(route, theme, lang);

  return (
    <Section
      id="live"
      title="Go on, touch everything"
      intro={
        <p>
          This is the real interface running in your browser on sample data: 1 MB, no account, no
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
            <iframe key={src} src={src} title="Koda, running on sample data" />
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
