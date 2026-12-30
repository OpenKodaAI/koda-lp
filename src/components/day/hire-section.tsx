"use client";

import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { BookOpen, Check, Dices, Plus, UserPlus } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { EffortPill, EffortRange, EffortSlider, effortNotes } from "@/components/effort/effort-slider";
import type { Brand } from "@/koda/brands";
import { mascotAccessories } from "@/koda/mascots/catalog";
import { mascotHueColor, mascotHues, mascotPalette } from "@/koda/mascots/color";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { mascotShapes } from "@/koda/mascots/shapes";
import type { MascotSpec } from "@/koda/mascots/types";
import { models, nearestEffort, type Effort, type Model } from "@/koda/models";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useWide } from "@/lib/use-wide";
import { focusLater } from "@/lib/focus-later";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { setTeammate, useTeammate, type Teammate } from "./store";

const names = ["Pip", "Moss", "Otto", "Lumen", "Biscuit", "Tofu", "Wren", "Miso", "Clover", "Figo", "Zuca", "Bento"];
const roles = ["Release manager", "Data analyst", "Support triage", "Translator", "Bug hunter", "Meeting notes", "Growth", "Security review"];
const labels: Record<string, string> = { none: "Nothing", tophat: "Top hat", bowtie: "Bow tie" };
const label = (id: string) => labels[id] ?? id[0]!.toUpperCase() + id.slice(1);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

/** What happens before an answer, level by level, in the app's own terms. */
const paths: Record<Effort, string[]> = {
  none: ["Answer"],
  minimal: ["Glance", "Answer"],
  low: ["Think", "Answer"],
  medium: ["Think", "Plan", "Answer"],
  high: ["Think", "Plan", "Answer", "Check"],
  xhigh: ["Think", "Plan", "Answer", "Check", "Recheck"],
  max: ["Think", "Explore", "Compare", "Plan", "Answer", "Check", "Recheck"],
};

/** Skills of the sample workspace. */
const skills = ["Release notes", "Code review checklist", "Bug triage", "Competitor brief", "Launch checklist", "Weekly summary"];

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
  const [effort, setEffort] = useState<Effort>(models[0]!.start ?? "medium");
  const [access, setAccess] = useState<Record<string, Access>>({ Slack: "Read" });
  const [learned, setLearned] = useState<string[]>(["Release notes"]);
  // After a change of effort it thinks for as long as the new level takes.
  const [pondering, setPondering] = useState(false);
  const pondered = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pondered.current), []);
  const [reaction, setReaction] = useState<MascotReaction>();
  const teammate = useTeammate();
  const wide = useWide();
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
    const chosen = models.find((m) => m.id === teammate.model) ?? models[0]!;
    setModel(chosen);
    if (teammate.effort) setEffort(nearestEffort(teammate.effort, chosen.efforts));
    if (teammate.access) setAccess(teammate.access as Record<string, Access>);
    if (teammate.skills) setLearned(teammate.skills);
  }, [teammate]);

  const known = name.trim();
  const greeting = useTyped(
    known ? `Hi, I'm ${known}. Tell me what you need and I'll take it from there.` : "Hi! Give me a name and tell me what you need.",
  );
  const connected = tools.filter((tool) => (access[tool.name] ?? "Off") !== "Off");
  const draft: Teammate = { name: known || "Pip", role: role.trim(), spec, model: model.id, effort, access, skills: learned };
  const joined = teammate !== null && JSON.stringify({ ...teammate, spec: { ...teammate.spec } }) === JSON.stringify(draft);

  const react = (kind: MascotReaction["kind"]) => setReaction((r) => ({ kind, key: Number(r?.key ?? 0) + 1 }));
  const change = (part: Partial<MascotSpec>) => {
    setSpec((s) => ({ ...s, ...part }));
    react("curious");
  };
  const ponder = (level: Effort) => {
    clearTimeout(pondered.current);
    setPondering(true);
    pondered.current = setTimeout(() => setPondering(false), 300 + paths[level].length * 420);
  };
  const chooseEffort = (next: Effort) => {
    setEffort(next);
    ponder(next);
  };
  const chooseModel = (next: Model) => {
    setModel(next);
    // Koda keeps your level when the new model has it, and rounds to the nearest when it does not.
    setEffort((level) => nearestEffort(level, next.efforts));
    react("nod");
  };
  const teach = (skill: string) => {
    setLearned((list) => (list.includes(skill) ? list.filter((s) => s !== skill) : [...list, skill]));
    react(learned.includes(skill) ? "curious" : "happy");
  };

  /** Pixel makes someone, and stops where the hiring starts. */
  const script = async (act: Act) => {
    if (teammate && !wide) return;
    if (teammate) {
      // You already have someone: only turn the pages.
      for (const t of ["Brain", "Abilities", "Look"]) {
        await act.press(`#maker-tab-${t}`);
        await act.wait(1600);
      }
      return;
    }
    await act.press('label[title="Star"]');
    await act.wait(350);
    await act.press('label[title="Mint"]');
    await act.wait(350);
    await act.press('label[title="Top hat"]');
    act.say("Obviously");
    await act.wait(1100);
    if (!wide) {
      // On a phone the three pages have different heights, and turning them would move the screen.
      await act.press('label[title="Glasses"]');
      await act.wait(900);
      return;
    }
    await act.press("#maker-tab-Brain");
    await act.wait(500);
    await act.press('[data-model="mistral-large-4"]');
    act.say("This one has three levels");
    await act.wait(1700);
    await act.press('[data-model="claude-sonnet-5-6"]');
    act.say("This one has five");
    await act.wait(1300);
    for (const level of ["high", "xhigh", "max"] as const) {
      chooseEffort(level);
      await act.wait(260);
      await act.point(".effort-thumb");
      await act.wait(200);
    }
    act.say("Give it a moment");
    await act.wait(3000);
    chooseEffort("medium");
    await act.wait(260);
    await act.point(".effort-thumb");
    await act.wait(500);
    await act.press("#maker-tab-Abilities");
    await act.wait(300);
    await act.press('[data-skill="Launch checklist"]');
    await act.wait(300);
    await act.press('[data-skill="Weekly summary"]');
    await act.wait(700);
    await act.point("[data-join]");
    act.say("The hiring is yours");
    await act.wait(2600);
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
          A look, a brain and a few abilities: about two minutes in the app. Make one here and it stays
          with the team for the rest of the page.
        </p>
      }
    >
      <Show who="pixel" doing="making someone" script={script}>
      <div ref={ref} className="maker">
        <div className="maker-stage" style={{ "--halo": mascotHueColor(spec.hue, { l: 0.8, c: 0.12, alpha: 0.5 }) } as CSSProperties}>
          <p className="maker-says">
            <span className="sr-only">{known ? `Hi, I'm ${known}.` : ""}</span>
            <span aria-hidden>{greeting.shown || " "}</span>
          </p>
          <Mascot spec={spec} mood={pondering ? "thinking" : joined ? "success" : greeting.typing ? "speaking" : "idle"} size={280} reaction={reaction} className="maker-koda" />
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
            {model.efforts.length ? <EffortPill effort={effort} levels={model.efforts} /> : null}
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
              {learned.length ? (
                <span className="maker-learned" title={learned.join(", ")}>
                  <BookOpen className="size-4" strokeWidth={1.75} aria-hidden />
                  {learned.length} {learned.length === 1 ? "skill" : "skills"}
                </span>
              ) : null}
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
                      <label key={m.id} className="maker-model" data-model={m.id}>
                        <input type="radio" name="model" checked={m.id === model.id} onChange={() => chooseModel(m)} />
                        <BrandLogo brand={m.brand} size={22} />
                        <span>
                          <b>{m.name}</b>
                          <small>{m.from}</small>
                        </span>
                        <EffortRange levels={m.efforts} value={m.id === model.id ? effort : undefined} />
                      </label>
                    ))}
                  </div>
                </fieldset>
                {model.efforts.length ? (
                  <div>
                    <label htmlFor="maker-effort" className="maker-legend">
                      How hard it thinks
                    </label>
                    <EffortSlider id="maker-effort" levels={model.efforts} value={effort} start={model.start} onChange={chooseEffort} />
                    <ol key={effort} className="think" aria-label="What happens before the answer" style={{ "--steps": paths[effort].length } as CSSProperties}>
                      {paths[effort].map((step, i) => (
                        <li key={step} style={{ "--i": i } as CSSProperties} data-answer={step === "Answer" || undefined}>
                          {step}
                        </li>
                      ))}
                    </ol>
                    <p className="min-h-[3em] text-[15px] text-fg-secondary">{effortNotes[effort]}</p>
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
              <>
              <fieldset>
                <legend>Skills it already knows on day one</legend>
                <div className="maker-skills">
                  {skills.map((skill) => {
                    const on = learned.includes(skill);
                    return (
                      <button key={skill} type="button" className="skill" data-skill={skill} aria-pressed={on} onClick={() => teach(skill)}>
                        {on ? <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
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
              </fieldset>
              </>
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
      </Show>
    </Section>
  );
}
