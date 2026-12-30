"use client";

import { ChevronUp, CircleHelp, Coins, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { team } from "@/koda/team";
import { chapters, formatClock, NIGHT_FROM } from "./schedule";
import { useChapter, useDeeds, useTeammate, waitingOnYou } from "./store";
import "./day-bar.css";

const icon = { className: "size-3.5 shrink-0", strokeWidth: 1.75, "aria-hidden": true } as const;

/**
 * The status bar is the day. Sections are stops on a line, the sun travels along it as you scroll,
 * and dragging the sun scrolls the page. After dusk it is the moon.
 */
export function DayBar() {
  const index = useChapter();
  const chapter = chapters[index]!;
  const deeds = useDeeds();
  const needsYou = waitingOnYou(deeds, chapter, chapters);
  const running = deeds.halted ? 0 : chapter.running;
  const people = team.length + (useTeammate() ? 1 : 0);
  const Sky = index >= NIGHT_FROM ? Moon : Sun;

  return (
    <footer className="statusbar daybar">
      <button type="button" className="daybar-now" popoverTarget="day-menu" aria-label={`Sections of the day. Now: ${chapter.label}`}>
        <Sky {...icon} />
        <span data-clock className="tabular inline-block min-w-[2.6em] text-left font-medium">
          {formatClock(chapters[0]!.at)}
        </span>
        <span className="daybar-label">{chapter.label}</span>
        <ChevronUp {...icon} className="daybar-label size-3.5 text-fg-muted" />
      </button>

      <nav id="day-menu" popover="auto" className="day-menu" aria-label="Sections">
        {chapters.map((c, i) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            aria-current={i === index ? "location" : undefined}
            onClick={() => document.getElementById("day-menu")?.hidePopover()}
          >
            <span className="tabular text-fg-muted">{formatClock(c.at)}</span>
            {c.label}
          </a>
        ))}
      </nav>

      <div className="day-line" style={{ "--stops": chapters.length } as React.CSSProperties}>
        <nav aria-label="The day, section by section" className="day-stops">
          {chapters.map((c, i) => (
            <a key={c.id} href={`#${c.id}`} title={formatClock(c.at)} aria-current={i === index ? "location" : undefined}>
              {c.label}
            </a>
          ))}
        </nav>
        <span className="day-track" aria-hidden />
        <input data-sun type="range" min={0} max={1000} step={1} defaultValue={0} aria-label="Time of day" className="day-sun" data-moon={index >= NIGHT_FROM} />
      </div>

      {/* The team stands here once the hero is gone (see ledge.css). */}
      <span data-team-slot className="daybar-team" style={{ "--people": people } as React.CSSProperties} aria-hidden />

      <span className="flex shrink-0 items-center gap-4" title="Figures from the sample day this page follows">
        <span className="flex items-center gap-1.5 max-xl:hidden">
          <span className={cn("size-2 rounded-full", deeds.halted ? "bg-danger" : running ? "bg-warning" : "bg-line-strong")} aria-hidden />
          <span className="tabular">{deeds.halted ? "All stopped" : `${running} running`}</span>
        </span>
        <span className={cn("flex items-center gap-1.5", needsYou > 0 ? "text-fg" : "max-md:hidden")}>
          <CircleHelp {...icon} className={cn(icon.className, needsYou > 0 && "text-warning")} />
          <span className="tabular">
            {needsYou}
            <span className="max-md:sr-only"> {needsYou === 1 ? "needs" : "need"} you</span>
          </span>
        </span>
        <span className="flex items-center gap-1.5 max-sm:hidden">
          <Coins {...icon} />
          <span data-cost className="tabular">
            $0.40
          </span>
        </span>
      </span>
    </footer>
  );
}
