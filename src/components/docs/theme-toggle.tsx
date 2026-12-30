"use client";

import { Moon, Sun } from "lucide-react";

/** Flips the docs between light and dark. The script in the root layout restores the choice. */
export function ThemeToggle() {
  const flip = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("koda:theme", next);
    } catch {
      // Not remembered, still applied.
    }
  };
  return (
    <button type="button" className="tab !px-2" onClick={flip} aria-label="Switch between light and dark">
      <Sun className="theme-sun size-4" strokeWidth={1.75} aria-hidden />
      <Moon className="theme-moon size-4" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
