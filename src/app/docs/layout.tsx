import type { ReactNode } from "react";
import { DocsBar } from "@/components/docs/docs-bar";
import { DocsNav } from "@/components/docs/docs-nav";
import { NavDrawer } from "@/components/docs/nav-drawer";
import { Search } from "@/components/search/search";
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
            <span className="lg:hidden">
              <Search shape="icon" keys="narrow" />
            </span>
            <ThemeToggle />
          </>
        }
      />
      <aside className="docs-side" aria-label="Documentation">
        <Search shape="field" keys="wide" />
        <DocsNav />
      </aside>
      <div className="window-frame ambient" />
      <main id="main" tabIndex={-1} className="docs-main outline-none">{children}</main>
      <DocsBar />
    </div>
  );
}
