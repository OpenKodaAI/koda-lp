"use client";

import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Check, Dices, UserPlus } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { EffortPill, EffortSlider, effortNotes, type Effort } from "@/components/effort/effort-slider";
import type { Brand } from "@/koda/brands";
import { mascotAccessories } from "@/koda/mascots/catalog";
import { mascotHueColor, mascotHues, mascotPalette } from "@/koda/mascots/color";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { mascotShapes } from "@/koda/mascots/shapes";
import type { MascotSpec } from "@/koda/mascots/types";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Section } from "./section";
import { focusLater } from "@/lib/focus-later";
import { setTeammate, useTeammate, type Teammate } from "./store";

const names = ["Pip", "Moss", "Otto", "Lumen", "Biscuit", "Tofu", "Wren", "Miso", "Clover", "Figo", "Zuca", "Bento"];
const roles = ["Release manager", "Data analyst", "Support triage", "Translator", "Bug hunter", "Meeting notes", "Growth", "Security review"];
const labels: Record<string, string> = { none: "Nothing", tophat: "Top hat", bowtie: "Bow tie" };
const label = (id: string) => labels[id] ?? id[0]!.toUpperCase() + id.slice(1);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

/** Models of the app's sample catalogue, with the effort levels each one offers there. */
const models: { id: string; name: string; from: string; brand: Brand; efforts: Effort[] }[] = [
  { id: "claude", name: "Claude Sonnet 5.5", from: "Anthropic", brand: "claude", efforts: ["off", "low", "medium", "high", "max"] },
  { id: "gpt", name: "GPT-6 Astra", from: "OpenAI", brand: "openai", efforts: ["off", "low", "medium", "high"] },
  { id: "gemini", name: "Gemini 3.5 Pro", from: "Google", brand: "gemini", efforts: ["low", "high"] },
  { id: "grok", name: "Grok 4.7", from: "xAI", brand: "grok", efforts: ["low", "high"] },
  { id: "mistral", name: "Mistral Large 3", from: "Mistral", brand: "mistral", efforts: ["low", "medium", "high"] },
  { id: "deepseek", name: "DeepSeek V4", from: "DeepSeek", brand: "deepseek", efforts: ["off", "high"] },
  { id: "qwen", name: "Qwen3 Coder 32B", from: "On your computer, through Ollama", brand: "qwen", efforts: [] },
];

const tools: { brand: Brand; name: string }[] = [
  { brand: "slack", name: "Slack" },
  { brand: "gmail", name: "Gmail" },
  { brand: "notion", name: "Notion" },
  { brand: "google-drive", name: "Google Drive" },
  { brand: "figma", name: "Figma" },
];
const levels = ["Off", "Read", "Read & write"] as const;
type Access = (typeof levels)[number];

const tabs = ["Look", "Brain", "Abilities"] as const;
type Tab = (typeof tabs)[number];

const Option = memo(function Option({ spec }: { spec: MascotSpec }) {
  return <Mascot spec={spec} size={52} animated={false} extras={false} />;
});

/** Writes a line letter by letter after a short pause, as the app's preview does. */
function useTyped(text: string): { shown: string; typing: boolean } {
  const reduced = useReducedMotion();
  const [count, setCount] = useState(text.length);
  const first = useRef(true);
  useEffect(() => {
    if (first.current || reduced) {
      first.current = false;
      setCount(text.length);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const step = (n: number) => {
      setCount(n);
      if (n < text.length) timer = setTimeout(step, 22, n + 1);
    };
    timer = setTimeout(step, 480, 0);
    return () => clearTimeout(timer);
  }, [text, reduced]);
  return { shown: text.slice(0, count), typing: count < text.length };
}

export function HireSection() {
  const [tab, setTab] = useState<Tab>("Look");
  const [name, setName] = useState("Pip");
  const [role, setRole] = useState("Release manager");
  const [spec, setSpec] = useState<MascotSpec>({ seed: "pip", shape: "cloud", hue: "honey", accessory: "cap" });
  const [model, setModel] = useState(models[0]!);
  const [effort, setEffort] = useState<Effort>("medium");
  const [access, setAccess] = useState<Record<string, Access>>({ Slack: "Read" });
  const [reaction, setReaction] = useState<MascotReaction>();
  const teammate = useTeammate();
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: "600px" });

  // Come back later and your teammate is in the form, as you left it.
  const restored = useRef(false);
  useEffect(() => {
    if (!teammate || restored.current) return;
    restored.current = true;
    setName(teammate.name);
    setRole(teammate.role);
    setSpec(teammate.spec);
    setModel(models.find((m) => m.id === teammate.model) ?? models[0]!);
    if (teammate.effort) setEffort(teammate.effort);
    if (teammate.access) setAccess(teammate.access as Record<string, Access>);
  }, [teammate]);

  const known = name.trim();
  const greeting = useTyped(
    known ? `Hi, I'm ${known}. Tell me what you need and I'll take it from there.` : "Hi! Give me a name and tell me what you need.",
  );
  const connected = tools.filter((tool) => (access[tool.name] ?? "Off") !== "Off");
  const draft: Teammate = { name: known || "Pip", role: role.trim(), spec, model: model.id, effort, access };
  const joined = teammate !== null && JSON.stringify({ ...teammate, spec: { ...teammate.spec } }) === JSON.stringify(draft);

  const react = (kind: MascotReaction["kind"]) => setReaction((r) => ({ kind, key: Number(r?.key ?? 0) + 1 }));
  const change = (part: Partial<MascotSpec>) => {
    setSpec((s) => ({ ...s, ...part }));
    react("curious");
  };
  const chooseModel = (next: (typeof models)[number]) => {
    setModel(next);
    // The nearest level the new model has, as Koda rounds it.
    if (next.efforts.length && !next.efforts.includes(effort)) setEffort(next.efforts.at(-1)!);
    react("nod");
  };
  const surprise = () => {
    const next = pick(names.filter((n) => n !== name));
    setName(next);
    setRole(pick(roles));
    setSpec({
      seed: `${next}${Math.floor(Math.random() * 1e6)}`,
      shape: pick(mascotShapes),
      hue: pick(mascotHues),
      accessory: Math.random() < 0.7 ? pick(mascotAccessories.slice(1)) : "none",
    });
    react("happy");
  };
  const join = () => {
    if (joined) return;
    restored.current = true;
    setTeammate(draft);
    react("happy");
  };

  const moveTab = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]!;
    setTab(next);
    document.getElementById(`maker-tab-${next}`)?.focus();
  };

  return (
    <Section
      id="hire"
      head="stack"
      title="Make a teammate"
      intro={
        <p>
          A look, a brain and a few abilities. In the app it takes about two minutes. Make one here and
          it stays with the team for the rest of the page.
        </p>
      }
    >
      <div ref={ref} className="maker">
        <div className="maker-stage" style={{ "--halo": mascotHueColor(spec.hue, { l: 0.8, c: 0.12, alpha: 0.5 }) } as CSSProperties}>
          <p className="maker-says">
            <span className="sr-only">{known ? `Hi, I'm ${known}.` : ""}</span>
            <span aria-hidden>{greeting.shown || " "}</span>
          </p>
          <Mascot spec={spec} mood={joined ? "success" : greeting.typing ? "speaking" : "idle"} size={280} reaction={reaction} className="maker-koda" />
          <label className="sr-only" htmlFor="maker-name">
            Name
          </label>
          <input id="maker-name" className="maker-name" value={name} maxLength={14} autoComplete="off" spellCheck={false} placeholder="Name" onChange={(event) => setName(event.target.value)} />
          <label className="sr-only" htmlFor="maker-role">
            Role
          </label>
          <input id="maker-role" className="maker-role" value={role} maxLength={32} autoComplete="off" placeholder="Role" onChange={(event) => setRole(event.target.value)} />
          <p className="maker-facts">
            <BrandLogo brand={model.brand} />
            {model.name}
            {model.efforts.length ? <EffortPill effort={effort} /> : null}
            <span className="maker-tools">
              <AnimatePresence initial={false}>
                {connected.map((tool) => (
                  <motion.span
                    key={tool.name}
                    title={`${tool.name}: ${access[tool.name]}`}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 480, damping: 22 }}
                  >
                    <BrandLogo brand={tool.brand} size={17} />
                  </motion.span>
                ))}
              </AnimatePresence>
            </span>
          </p>
        </div>

        <div>
          <div role="tablist" aria-label="Parts of an agent" className="maker-tabs" onKeyDown={moveTab}>
            {tabs.map((t) => (
              <button
                key={t}
                id={`maker-tab-${t}`}
                type="button"
                role="tab"
                aria-selected={t === tab}
                aria-controls="maker-panel"
                tabIndex={t === tab ? 0 : -1}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <div id="maker-panel" role="tabpanel" aria-labelledby={`maker-tab-${tab}`} className="maker-controls">
            {tab === "Look" ? (
              <>
                <fieldset>
                  <legend>Body</legend>
                  <div className="maker-options">
                    {mascotShapes.map((shape) => (
                      <label key={shape} className="maker-option" title={label(shape)}>
                        <input type="radio" name="shape" checked={spec.shape === shape} onChange={() => change({ shape })} aria-label={label(shape)} />
                        {near ? <Option spec={{ seed: shape, shape, hue: spec.hue, accessory: "none" }} /> : null}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Coat</legend>
                  <div className="maker-options">
                    {mascotHues.map((hue) => {
                      const palette = mascotPalette(hue);
                      return (
                        <label key={hue} className="maker-option maker-swatch" title={label(hue)}>
                          <input type="radio" name="hue" checked={spec.hue === hue} onChange={() => change({ hue })} aria-label={label(hue)} />
                          <span style={{ background: `radial-gradient(circle at 35% 28%, ${palette.light}, ${palette.base} 45%, ${palette.dark})` }} />
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>One accessory</legend>
                  <div className="maker-options">
                    {mascotAccessories.map((accessory) => (
                      <label key={accessory} className="maker-option" title={label(accessory)}>
                        <input type="radio" name="accessory" checked={spec.accessory === accessory} onChange={() => change({ accessory })} aria-label={label(accessory)} />
                        {near ? <Option spec={{ seed: "option", shape: "circle", hue: "fog", accessory }} /> : null}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : null}

            {tab === "Brain" ? (
              <>
                <fieldset>
                  <legend>Model, from the providers you connect</legend>
                  <div className="maker-models">
                    {models.map((m) => (
                      <label key={m.id} className="maker-model">
                        <input type="radio" name="model" checked={m.id === model.id} onChange={() => chooseModel(m)} />
                        <BrandLogo brand={m.brand} size={22} />
                        <span>
                          <b>{m.name}</b>
                          <small>{m.from}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {model.efforts.length ? (
                  <div>
                    <label htmlFor="maker-effort" className="maker-legend">
                      How hard it thinks
                    </label>
                    <EffortSlider id="maker-effort" levels={model.efforts} value={effort} onChange={(next) => { setEffort(next); react(next === "max" ? "happy" : "nod"); }} />
                    <p className="mt-3 min-h-[3em] text-[15px] text-fg-secondary">{effortNotes[effort]}</p>
                  </div>
                ) : (
                  <p className="text-[15px] text-fg-secondary">
                    This model has no effort control, so Koda does not show one. It runs on your own machine
                    and sends nothing out.
                  </p>
                )}
              </>
            ) : null}

            {tab === "Abilities" ? (
              <fieldset>
                <legend>What it may touch in the services you connect</legend>
                <ul className="maker-access">
                  {tools.map((tool) => {
                    const value = access[tool.name] ?? "Off";
                    return (
                      <li key={tool.name}>
                        <BrandLogo brand={tool.brand} size={22} />
                        <span id={`tool-${tool.brand}`} className="font-medium">
                          {tool.name}
                        </span>
                        <span role="radiogroup" aria-labelledby={`tool-${tool.brand}`} className="segmented">
                          {levels.map((level) => (
                            <label key={level} className={cn(value === level && "on")}>
                              <input
                                type="radio"
                                name={`access-${tool.brand}`}
                                checked={value === level}
                                onChange={() => {
                                  setAccess((a) => ({ ...a, [tool.name]: level }));
                                  react(level === "Off" ? "curious" : "happy");
                                }}
                              />
                              {level}
                            </label>
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 text-[15px] text-fg-secondary">
                  Skills and knowledge go here too: the way you write release notes, the brand guide, a folder
                  of docs.
                </p>
              </fieldset>
            ) : null}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" data-join onClick={join} aria-disabled={joined}>
              {joined ? <Check className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
              {joined ? `${draft.name} is on the team` : teammate ? `Update ${teammate.name}` : "Add to the team"}
            </button>
            <button type="button" className="btn btn-quiet" onClick={surprise}>
              <Dices className="size-4" aria-hidden />
              Surprise me
            </button>
            {teammate ? (
              <button type="button" className="link text-sm" onClick={() => { setTeammate(null); focusLater(ref.current, "[data-join]"); }}>
                Say goodbye to {teammate.name}
              </button>
            ) : null}
          </div>
          <p className="mt-4 text-sm text-fg-muted" role="status">
            {teammate ? `Look down: ${teammate.name} is on the status bar, on Home's list and in the channel, and will be here next time too.` : "It joins the others on the status bar, on Home and in the channel."}
          </p>
        </div>
      </div>
    </Section>
  );
}
