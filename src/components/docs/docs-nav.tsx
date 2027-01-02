"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { sections } from "@/lib/docs/nav";

/** The sidebar: each section is looked after by one agent, and the one you are in is open. */
export function DocsNav() {
  const path = usePathname();
  const home = path === "/docs";
  return (
    <nav className="docs-nav" aria-label="Pages">
      {sections.map((section, i) => {
        const here = section.pages.some((page) => path === `/docs/${page.slug}`);
        return (
          <details key={section.id} open={here || (home && i === 0)}>
            <summary>
              <Mascot spec={agent(section.host).spec} mood={here ? "idle" : "sleeping"} size={26} animated={here} extras={false} />
              {section.label}
              <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden />
            </summary>
            <ul>
              {section.pages.map((page) => (
                <li key={page.slug}>
                  <Link href={`/docs/${page.slug}`} aria-current={path === `/docs/${page.slug}` ? "page" : undefined}>
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}
