"use client";

import {
  AppWindow,
  ChartColumn,
  ChevronUp,
  CircleHelp,
  Coins,
  House,
  ListChecks,
  LockKeyhole,
  MessagesSquare,
  Moon,
  Smartphone,
  SquareTerminal,
  Sun,
  Sunrise,
  UserRoundPlus,
  Utensils,
  Workflow,
  GitPullRequest,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { team } from "@/koda/team";
import { chapters, formatClock, NIGHT_FROM } from "./schedule";
import { useChapter, useDeeds, useTeammate, waitingOnYou } from "./store";
import "./day-bar.css";

const icon = { className: "size-3.5 shrink-0", strokeWidth: 1.75, "aria-hidden": true } as const;

const icons: Record<string, LucideIcon> = {
  top: Sunrise,
  home: House,
  chat: MessagesSquare,
  hire: UserRoundPlus,
  lunch: Utensils,
  tasks: ListChecks,
  code: GitPullRequest,
  away: Smartphone,
  night: Workflow,
  cost: ChartColumn,
  live: AppWindow,
  keep: LockKeyhole,
  run: SquareTerminal,
};

/**
 * The dock is the day. Its navigation is the app's: one capsule, an icon for each place, and a thumb that
 * glides to where you are. The sun travels along the rim as you scroll, and dragging it scrolls the page.
 * After dusk it is the moon.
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
      <span className="daybar-side">
        <button type="button" className="daybar-now" popoverTarget="day-menu" aria-label={`Sections of the day. Now: ${chapter.label}`}>
          <Sky {...icon} />
          <span className="clock-now tabular inline-block min-w-[2.7em] text-left font-medium">
            {formatClock(chapters[0]!.at)}
          </span>
          <span className="daybar-label">{chapter.label}</span>
          <ChevronUp {...icon} className="size-3.5 text-fg-muted" />
        </button>
      </span>

      <nav id="day-menu" popover="auto" className="day-menu" aria-label="Sections">
        {chapters.map((c, i) => {
          const Icon = icons[c.id] ?? Sun;
          return (
            <a
              key={c.id}
              href={`#${c.id}`}
              aria-current={i === index ? "location" : undefined}
              onClick={() => document.getElementById("day-menu")?.hidePopover()}
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {c.label}
              <span className="tabular text-fg-muted">{formatClock(c.at)}</span>
            </a>
          );
        })}
      </nav>

      <div className="day-line" style={{ "--stops": chapters.length, "--here": index } as CSSProperties}>
        <nav aria-label="The day, section by section" className="day-stops">
          <span className="day-thumb" aria-hidden />
          {chapters.map((c, i) => {
            const Icon = icons[c.id] ?? Sun;
            return (
              <a key={c.id} href={`#${c.id}`} aria-label={c.label} data-tip={`${formatClock(c.at)} ${c.label}`} aria-current={i === index ? "location" : undefined}>
                <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              </a>
            );
          })}
        </nav>
        <span className="day-track" aria-hidden />
        <input data-sun type="range" min={0} max={1000} step={1} defaultValue={0} aria-label="Time of day" className="day-sun" data-moon={index >= NIGHT_FROM} />
      </div>

      <span className="daybar-side daybar-end">
        {/* The team stands here once the hero is gone (see ledge.css). */}
        <span data-team-slot className="daybar-team" style={{ "--people": people } as CSSProperties} aria-hidden />
        <span className="flex shrink-0 items-center gap-4" title="Figures from the sample day this page follows">
          <span className="daybar-running">
            <span className={cn("size-1.5 rounded-full", deeds.halted ? "bg-danger-mark" : running ? "bg-warning-mark" : "bg-line-strong")} aria-hidden />
            <span className="tabular">{deeds.halted ? "All stopped" : `${running} running`}</span>
          </span>
          <span className={cn("flex items-center gap-1.5", needsYou > 0 ? "text-fg" : "max-md:hidden")}>
            <CircleHelp {...icon} className={cn(icon.className, needsYou > 0 && "text-warning-mark")} />
            <span className="tabular">
              {needsYou}
              <span className="daybar-words"> {needsYou === 1 ? "needs" : "need"} you</span>
            </span>
          </span>
          <span className="flex items-center gap-1.5 max-sm:hidden">
            <Coins {...icon} />
            <span data-cost className="tabular">
              $0.40
            </span>
          </span>
        </span>
      </span>
    </footer>
  );
}
