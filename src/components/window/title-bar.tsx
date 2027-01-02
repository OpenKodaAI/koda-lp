import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, Home, SquareArrowOutUpRight } from "lucide-react";
import { KodaMark } from "@/components/koda-mark";
import { LIVE_URL, REPO_URL } from "@/koda/site";
import { GitHubIcon } from "@/components/github-icon";

/** The strip above the page. Pages sit in one capsule with a raised thumb, as the app's navigation does. */
export function TitleBar({
  current,
  leading,
  trailing,
}: {
  current: "home" | "docs";
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  const icon = { className: "size-4", strokeWidth: 1.75, "aria-hidden": true } as const;
  return (
    <header className="titlebar">
      {leading}
      <Link href="/" className="mr-1 flex h-9 items-center gap-1.5 rounded-full pr-2.5 pl-1.5 text-[15px] font-medium tracking-tight sm:mr-2">
        <KodaMark size={26} />
        Koda
      </Link>
      <nav aria-label="Site" className="tabs">
        <Link href="/" className="tab max-sm:hidden" aria-current={current === "home" ? "page" : undefined}>
          <Home {...icon} />
          Home
        </Link>
        <Link href="/docs" className="tab" aria-current={current === "docs" ? "page" : undefined}>
          <BookOpen {...icon} />
          Docs
        </Link>
        <a href={LIVE_URL} target="_blank" rel="noopener" className="tab max-sm:hidden">
          <SquareArrowOutUpRight {...icon} />
          Live app
        </a>
      </nav>
      <div className="ml-auto flex items-center gap-1">
        {trailing}
        <a href={REPO_URL} className="tab" aria-label="Koda on GitHub">
          <GitHubIcon className="size-4" />
          <span className="max-sm:hidden">GitHub</span>
        </a>
      </div>
    </header>
  );
}
