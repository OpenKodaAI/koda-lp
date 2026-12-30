"use client";

import { CircleHelp, Coins, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { chapters, NIGHT_FROM, formatClock } from "./schedule";
import { useChapter } from "./store";

/** The status bar: the time, where you are in the day, and what the sample team is up to. */
export function DayBar() {
  const index = useChapter();
  const chapter = chapters[index]!;
  const Sky = index >= NIGHT_FROM ? Moon : Sun;
  const icon = { className: "size-3.5 shrink-0", strokeWidth: 1.75, "aria-hidden": true } as const;

  return (
    <footer className="statusbar">
      <span className="flex items-center gap-1.5 text-fg">
        <Sky {...icon} />
        <span data-clock className="tabular inline-block min-w-[2.6em] font-medium">
          {formatClock(chapters[0]!.at)}
        </span>
      </span>

      <nav aria-label="The day, section by section" className="min-w-0 flex-1 max-lg:hidden">
        <ol className="flex items-center">
          {chapters.map((c, i) => (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={i === index ? "location" : undefined}
                className={cn(
                  "block rounded-md px-2 py-1 transition-colors duration-150 hover:bg-hover hover:text-fg",
                  i === index && "font-medium text-fg",
                )}
              >
                {c.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <span className="font-medium text-fg lg:hidden">{chapter.label}</span>

      <span className="ml-auto flex items-center gap-4" title="Figures from the sample day this page follows">
        <span className="flex items-center gap-1.5 max-sm:hidden">
          <span
            className={cn("size-2 rounded-full", chapter.running ? "bg-warning" : "bg-line-strong")}
            aria-hidden
          />
          <span className="tabular">{chapter.running} running</span>
        </span>
        <span className={cn("flex items-center gap-1.5 max-xl:hidden", chapter.needsYou > 0 && "text-fg")}>
          <CircleHelp {...icon} className={cn(icon.className, chapter.needsYou > 0 && "text-warning")} />
          <span className="tabular">
            {chapter.needsYou} {chapter.needsYou === 1 ? "needs" : "need"} you
          </span>
        </span>
        <span className="flex items-center gap-1.5">
          <Coins {...icon} />
          <span data-cost className="tabular">
            $0.40
          </span>
          <span className="max-sm:hidden">today, sample day</span>
        </span>
      </span>
    </footer>
  );
}
