import type { ReactNode } from "react";
import { DocsBar } from "@/components/docs/docs-bar";
import { DocsNav } from "@/components/docs/docs-nav";
import { NavDrawer } from "@/components/docs/nav-drawer";
import { Search } from "@/components/docs/search";
import { ThemeToggle } from "@/components/docs/theme-toggle";
import { TitleBar } from "@/components/window/title-bar";
import "@/components/docs/docs.css";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="docs">
      <TitleBar
        current="docs"
        leading={
          <NavDrawer>
            <DocsNav />
          </NavDrawer>
        }
        trailing={
          <>
            <span className="md:hidden">
              <Search compact />
            </span>
            <ThemeToggle />
          </>
        }
      />
      <aside className="docs-side" aria-label="Documentation">
        <Search />
        <DocsNav />
      </aside>
      <div className="window-frame" />
      <main className="docs-main">{children}</main>
      <DocsBar />
    </div>
  );
}
