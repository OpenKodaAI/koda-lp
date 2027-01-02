import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { sections } from "@/lib/docs/nav";
import { shareCard } from "@/lib/docs/share";

const DESCRIPTION =
  "How Koda works, screen by screen and process by process: agents, chat, tasks, automations, code, remote access, providers, safety and the Core.";

export const metadata: Metadata = {
  title: { absolute: "Koda docs" },
  description: DESCRIPTION,
  alternates: { canonical: "/docs" },
  ...shareCard("Koda docs", DESCRIPTION, "/docs"),
};

export default function DocsHome() {
  return (
    <div className="docs-home">
      <h1>The team will show you around</h1>
      <p className="docs-home-intro">
        Each agent looks after one part of these docs. Start with Nova if you are new, or go straight
        to whoever knows the thing you need.
      </p>
      <ul>
        {sections.map((section) => {
          const host = agent(section.host);
          return (
            <li key={section.id}>
              <Mascot spec={host.spec} mood={host.id === "sage" ? "sleeping" : "idle"} size={112} />
              <div>
                <h2>{section.label}</h2>
                <p>
                  {host.name}: {section.about}
                </p>
              </div>
              <ol>
                {section.pages.map((page) => (
                  <li key={page.slug}>
                    <Link href={`/docs/${page.slug}`}>{page.title}</Link>
                  </li>
                ))}
              </ol>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
