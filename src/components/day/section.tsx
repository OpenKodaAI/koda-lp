import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One stop in the day: a heading, a short paragraph and the thing itself. */
export function Section({
  id,
  title,
  intro,
  children,
  className,
  head = "side",
}: {
  id: string;
  title: ReactNode;
  intro: ReactNode;
  children: ReactNode;
  className?: string;
  /** Where the paragraph goes: beside the title or under it. */
  head?: "side" | "stack";
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("stop", className)}>
      <div className="stop-head" data-head={head}>
        <h2 id={`${id}-title`} className="stop-title">
          {title}
        </h2>
        <div className="stop-intro">{intro}</div>
      </div>
      {children}
    </section>
  );
}
