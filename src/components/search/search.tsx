"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppWindow, Clock, Search as SearchIcon, Terminal } from "lucide-react";
import { chapters, formatClock } from "@/components/day/schedule";
import { Mascot } from "@/koda/mascots/Mascot";
import { liveHref, REPO_URL } from "@/koda/site";
import { agent } from "@/koda/team";
import type { SearchEntry } from "@/lib/docs/load";
import { sectionOf } from "@/lib/docs/nav";
import { cn } from "@/lib/cn";
import "./search.css";

interface Item {
  id: string;
  group: "The day" | "The app" | "Docs" | "Commands";
  title: string;
  context?: string;
  text: string;
  href: string;
  icon: ReactNode;
  /** Opens in its own tab, or copies instead of going anywhere. */
  external?: boolean;
  copy?: string;
  /** Shown before anything is typed. */
  first?: boolean;
}

const glyph = { className: "size-[18px]", strokeWidth: 1.75, "aria-hidden": true } as const;

const screens: [string, string, string][] = [
  ["Home", "/home", "agents tasks git today"],
  ["Chat with a channel", "/chat/launch", "conversation message mention"],
  ["Every kind of answer", "/chat/dm-rune", "blocks charts diff decision form"],
  ["Inbox", "/inbox", "questions approvals failures needs you"],
  ["Create an agent", "/agents/new", "new teammate mascot model"],
  ["Task board", "/tasks", "kanban workflow"],
  ["Automations", "/automations", "schedule webhook routine"],
  ["A pull request", "/code/acme-web/pulls/412", "code review git diff"],
  ["Model providers", "/providers", "anthropic openai ollama keys"],
  ["Integrations", "/integrations", "slack gmail notion mcp"],
  ["Reports", "/reports", "cost tokens usage"],
  ["Devices", "/settings/remote", "remote access phone pair tailscale tunnel relay host ssh"],
  ["Design system", "/_ds", "components gallery tokens"],
];

const fixed: Item[] = [
  ...chapters.slice(1).map((c): Item => ({
    id: `day-${c.id}`,
    group: "The day",
    title: c.label,
    context: formatClock(c.at),
    text: "",
    href: `/#${c.id}`,
    icon: <Clock {...glyph} />,
  })),
  ...screens.map(([title, route, text], i): Item => ({
    id: `app-${route}`,
    group: "The app",
    title,
    context: "live",
    text,
    href: liveHref(route),
    icon: <AppWindow {...glyph} />,
    external: true,
    first: i < 3,
  })),
  {
    id: "copy-clone",
    group: "Commands",
    title: "Copy the clone command",
    text: "install run git source",
    href: "",
    copy: `git clone ${REPO_URL}`,
    icon: <Terminal {...glyph} />,
    first: true,
  },
];

let cache: Promise<Item[]> | undefined;
const loadDocs = () =>
  (cache ??= fetch("/docs/search.json")
    .then((response) => (response.ok ? (response.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(String(response.status)))))
    .then((entries) =>
      entries.map((entry): Item => {
        const host = sectionOf(entry.slug)?.host ?? "nova";
        return {
          id: `docs-${entry.slug}-${entry.id}`,
          group: "Docs",
          title: entry.page,
          context: entry.heading,
          text: entry.text,
          href: `/docs/${entry.slug}${entry.id ? `#${entry.id}` : ""}`,
          icon: <Mascot spec={agent(host).spec} size={28} animated={false} />,
          first: entry.slug.startsWith("start/") && !entry.id,
        };
      }),
    )
    .catch((error) => {
      cache = undefined;
      throw error;
    }));

const never = () => () => {};
/** "⌘K" or "Ctrl K", and nothing on a touch screen. Empty until the browser is known. */
const shortcut = () =>
  window.matchMedia("(pointer: coarse)").matches ? "" : /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";

/** Titles count most, then the heading, then the text. Every word of the query must match. */
function rank(items: Item[], query: string): Item[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter((item) => item.first);
  return items
    .map((item) => {
      const title = item.title.toLowerCase();
      const context = (item.context ?? "").toLowerCase();
      const text = item.text.toLowerCase();
      let score = 0;
      for (const word of words) {
        const hit =
          (title.startsWith(word) ? 12 : title.includes(word) ? 8 : 0) +
          (context.startsWith(word) ? 9 : context.includes(word) ? 6 : 0) +
          (text.includes(word) ? 2 : 0);
        if (!hit) return { item, score: 0 };
        score += hit + (item.group === "Docs" && item.context ? 0 : 1);
      }
      return { item, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 14)
    .map((result) => result.item);
}

function excerpt(text: string, query: string): string {
  const word = query.toLowerCase().split(/\s+/).find((w) => w && text.toLowerCase().includes(w));
  const at = word ? text.toLowerCase().indexOf(word) : 0;
  const from = Math.max(0, at - 36);
  return `${from ? "…" : ""}${text.slice(from, from + 130)}`;
}

/**
 * Quick search, as in the app: one box for the sections of the day, the screens of the live app and
 * the docs. `shape` is how its button looks; `keys` is which window width answers ⌘K with it.
 */
export function Search({ shape, keys }: { shape: "field" | "icon" | "tab"; keys: "wide" | "narrow" | "always" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [docs, setDocs] = useState<Item[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const keysLabel = useSyncExternalStore(never, shortcut, () => "");
  const router = useRouter();
  const id = useId();
  const results = useMemo(() => {
    const found = rank([...fixed, ...(docs ?? [])], query);
    // Groups stay together, in the order their best result came.
    const groups = [...new Set(found.map((item) => item.group))];
    return groups.flatMap((group) => found.filter((item) => item.group === group));
  }, [docs, query]);

  const open = () => {
    if (dialog.current?.open) return;
    setQuery("");
    setActive(0);
    setFailed(false);
    setCopied(false);
    dialog.current?.showModal();
    input.current?.focus();
    loadDocs().then(setDocs, () => setFailed(true));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      if (keys !== "always" && wide !== (keys === "wide")) return;
      const typing = (event.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]");
      if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keys]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = async (item: Item | undefined) => {
    if (!item) return;
    if (item.copy) {
      await navigator.clipboard.writeText(item.copy).then(() => setCopied(true), () => undefined);
      return;
    }
    dialog.current?.close();
    if (item.external) window.open(item.href, "_blank", "noopener");
    else router.push(item.href);
  };

  return (
    <>
      <button
        type="button"
        className={shape === "field" ? "docs-search" : cn("tab", shape === "icon" && "!px-2")}
        onClick={open}
        aria-label={shape === "field" ? undefined : "Search"}
      >
        <SearchIcon className="size-4" strokeWidth={1.75} aria-hidden />
        {shape === "field" ? "Search" : null}
        {shape === "icon" || !keysLabel ? null : <kbd className={cn("kbd", shape === "field" && "ml-auto")}>{keysLabel}</kbd>}
      </button>
      <dialog ref={dialog} className="palette" aria-label="Search" onClick={(event) => event.target === dialog.current && dialog.current?.close()}>
        <div className="palette-input">
          <SearchIcon className="size-[18px] text-fg-muted" strokeWidth={1.75} aria-hidden />
          <input
            ref={input}
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
            aria-label="Search this site and the app"
            placeholder="Go to a section, a screen of the app or a page"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
              setCopied(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                setActive((i) => (results.length ? (i + step + results.length) % results.length : 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                void go(results[active]);
              }
            }}
          />
          <kbd className="kbd">Esc</kbd>
        </div>
        <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Results">
          {results.map((item, i) => (
            <li key={item.id} role="presentation">
              {results[i - 1]?.group !== item.group ? <p className="palette-group">{item.group}</p> : null}
              <div
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                className={cn("palette-row", i === active && "palette-row-on")}
                onPointerMove={() => setActive(i)}
                onClick={() => void go(item)}
              >
                <span className="palette-icon">{item.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {item.copy && copied ? "Copied" : item.title}
                    {item.context ? <span className="font-normal text-fg-muted"> · {item.context}</span> : null}
                  </span>
                  {item.group === "Docs" ? <span className="block truncate text-[13px] text-fg-muted">{excerpt(item.text, query)}</span> : null}
                </span>
              </div>
            </li>
          ))}
        </ul>
        {!results.length ? (
          <p className="palette-empty">
            <Mascot spec={agent("echo").spec} mood="waiting" size={56} extras={false} />
            Nothing found for “{query}”.
          </p>
        ) : null}
        {failed ? <p className="palette-empty">The docs did not load. Close this and try again.</p> : null}
        <p className="palette-foot" aria-hidden>
          <span>↑↓ move</span>
          <span>↵ open</span>
        </p>
      </dialog>
    </>
  );
}
