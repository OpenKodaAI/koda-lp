"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { sections } from "@/lib/docs/nav";

/** The sidebar: seven sections, each looked after by one agent. */
export function DocsNav() {
  const path = usePathname();
  return (
    <nav className="docs-nav" aria-label="Pages">
      {sections.map((section) => {
        const here = section.pages.some((page) => path === `/docs/${page.slug}`);
        return (
          <section key={section.id} aria-labelledby={`nav-${section.id}`}>
            <h2 id={`nav-${section.id}`}>
              <Mascot spec={agent(section.host).spec} mood={here ? "idle" : "sleeping"} size={26} animated={here} extras={false} />
              {section.label}
            </h2>
            <ul>
              {section.pages.map((page) => (
                <li key={page.slug}>
                  <Link href={`/docs/${page.slug}`} aria-current={path === `/docs/${page.slug}` ? "page" : undefined}>
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
