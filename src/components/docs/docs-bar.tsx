"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { GitCommitHorizontal } from "lucide-react";
import { useTeammate } from "@/components/day/store";
import { Mascot } from "@/koda/mascots/Mascot";
import { kodaSource } from "@/koda/site";
import { agent } from "@/koda/team";
import { sectionOf } from "@/lib/docs/nav";

/**
 * The docs' status bar. An agent walks along its line as you read: yours if you made one on the home
 * page, otherwise whoever looks after the section. When they reach the other side, you are done.
 */
export function DocsBar() {
  const path = usePathname();
  const teammate = useTeammate();
  const host = sectionOf(path.replace(/^\/docs\/?/, ""))?.host;
  const walker = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);
  const reader = teammate ?? (host ? agent(host) : undefined);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const progress = room > 40 ? Math.min(1, window.scrollY / room) : 0;
      walker.current?.style.setProperty("--read", progress.toFixed(4));
      setDone(progress > 0.985);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [path, reader?.name]);

  return (
    <footer className="statusbar docs-bar">
      <a href={kodaSource.url} className="flex shrink-0 items-center gap-1.5 hover:text-fg">
        <GitCommitHorizontal className="size-3.5" strokeWidth={1.75} aria-hidden />
        <span className="max-sm:sr-only">Checked against</span> koda@{kodaSource.short}
      </a>
      <span className="reading" aria-hidden>
        {reader ? (
          <span ref={walker} className="reader">
            <Mascot spec={reader.spec} mood={done ? "success" : "idle"} size={36} extras={false} />
          </span>
        ) : null}
      </span>
      <span className="shrink-0 max-md:hidden">Koda {kodaSource.version}, early</span>
    </footer>
  );
}
