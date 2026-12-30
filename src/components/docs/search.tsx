"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search as SearchIcon } from "lucide-react";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import type { SearchEntry } from "@/lib/docs/load";
import { sectionOf } from "@/lib/docs/nav";
import { cn } from "@/lib/cn";

let cache: Promise<SearchEntry[]> | undefined;
const loadIndex = () =>
  (cache ??= fetch("/docs/search.json")
    .then((response) => (response.ok ? (response.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(String(response.status)))))
    .catch((error) => {
      cache = undefined;
      throw error;
    }));

/** Titles count most, then headings, then the text. Every word of the query must match. */
function rank(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries.filter((entry) => !entry.id);
  return entries
    .map((entry) => {
      const page = entry.page.toLowerCase();
      const heading = entry.heading.toLowerCase();
      const text = entry.text.toLowerCase();
      let score = 0;
      for (const word of words) {
        const hit =
          (page.startsWith(word) ? 12 : page.includes(word) ? 8 : 0) +
          (heading.startsWith(word) ? 9 : heading.includes(word) ? 6 : 0) +
          (text.includes(word) ? 2 : 0);
        if (!hit) return { entry, score: 0 };
        score += hit + (entry.id ? 0 : 1);
      }
      return { entry, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((result) => result.entry);
}

function excerpt(entry: SearchEntry, query: string): string {
  const word = query.toLowerCase().split(/\s+/).find((w) => w && entry.text.toLowerCase().includes(w));
  const at = word ? entry.text.toLowerCase().indexOf(word) : 0;
  const from = Math.max(0, at - 36);
  return `${from ? "…" : ""}${entry.text.slice(from, from + 130)}`;
}

export function Search({ compact = false }: { compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [entries, setEntries] = useState<SearchEntry[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const id = useId();
  const results = useMemo(() => (entries ? rank(entries, query) : []), [entries, query]);

  const open = () => {
    if (dialog.current?.open) return;
    setQuery("");
    setActive(0);
    setFailed(false);
    dialog.current?.showModal();
    input.current?.focus();
    loadIndex().then(setEntries, () => setFailed(true));
  };

  useEffect(() => {
    // One palette answers the shortcut: the sidebar's, or the compact one when the sidebar is away.
    const onKey = (event: KeyboardEvent) => {
      const wanted = window.matchMedia("(min-width: 1024px)").matches ? !compact : compact;
      if (!wanted) return;
      const typing = (event.target as Element | null)?.closest?.("input, textarea, [contenteditable]");
      if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compact]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    dialog.current?.close();
    router.push(`/docs/${entry.slug}${entry.id ? `#${entry.id}` : ""}`);
  };

  return (
    <>
      <button type="button" className={compact ? "tab !px-2" : "docs-search"} onClick={open} aria-label={compact ? "Search the docs" : undefined}>
        <SearchIcon className="size-4" strokeWidth={1.75} aria-hidden />
        {compact ? null : (
          <>
            Search
            <kbd className="kbd ml-auto">⌘K</kbd>
          </>
        )}
      </button>
      <dialog
        ref={dialog}
        className="palette"
        aria-label="Search the docs"
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
      >
        <div className="palette-input">
          <SearchIcon className="size-[18px] text-fg-muted" strokeWidth={1.75} aria-hidden />
          <input
            ref={input}
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
            aria-label="Search the docs"
            placeholder="Search the docs"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                setActive((i) => (results.length ? (i + step + results.length) % results.length : 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(results[active]);
              }
            }}
          />
          <kbd className="kbd">Esc</kbd>
        </div>
        <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Results">
          {results.map((entry, i) => {
            const section = sectionOf(entry.slug);
            return (
              <li
                key={`${entry.slug}#${entry.id}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                className={cn("palette-row", i === active && "palette-row-on")}
                onPointerMove={() => setActive(i)}
                onClick={() => go(entry)}
              >
                {section ? <Mascot spec={agent(section.host).spec} size={28} animated={false} /> : null}
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {entry.page}
                    {entry.heading ? <span className="font-normal text-fg-secondary"> · {entry.heading}</span> : null}
                  </span>
                  <span className="block truncate text-[13px] text-fg-muted">{excerpt(entry, query)}</span>
                </span>
              </li>
            );
          })}
        </ul>
        {failed ? (
          <p className="palette-empty">The search index did not load. Close this and try again.</p>
        ) : entries && !results.length ? (
          <p className="palette-empty">
            <Mascot spec={agent("echo").spec} mood="waiting" size={56} extras={false} />
            Nothing found for “{query}”.
          </p>
        ) : null}
      </dialog>
    </>
  );
}
