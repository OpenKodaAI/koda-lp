"use client";

import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Binoculars, BookOpen, Bug, CalendarDays, ChevronRight, ListChecks, Rocket, ScrollText, type LucideIcon } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { effortNames, EffortRange, EffortSlider } from "@/components/effort/effort-slider";
import type { Brand } from "@/koda/brands";
import { mascotAccessories } from "@/koda/mascots/catalog";
import { mascotHueColor, mascotHues } from "@/koda/mascots/color";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { mascotShapes } from "@/koda/mascots/shapes";
import type { MascotHue, MascotSpec } from "@/koda/mascots/types";
import { disc } from "@/koda/plush/objects";
import { Plush } from "@/koda/plush/plush";
import { models, nearestEffort, type Effort, type Model } from "@/koda/models";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useWide } from "@/lib/use-wide";
import { focusLater } from "@/lib/focus-later";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { Words } from "./words";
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
const skills: { name: string; icon: LucideIcon; hue: MascotHue }[] = [
  { name: "Release notes", icon: ScrollText, hue: "coral" },
  { name: "Code review", icon: ListChecks, hue: "moss" },
  { name: "Bug triage", icon: Bug, hue: "honey" },
  { name: "Rival watch", icon: Binoculars, hue: "sky" },
  { name: "Launch list", icon: Rocket, hue: "iris" },
  { name: "Weekly recap", icon: CalendarDays, hue: "orchid" },
];
/** A tuft of every dye. */
const dyes = Object.fromEntries(mascotHues.map((hue) => [hue, disc(hue)]));
const patches = Object.fromEntries(skills.map((skill) => [skill.name, disc(skill.hue)]));

const tools: { brand: Brand; name: string }[] = [
  { brand: "slack", name: "Slack" },
  { brand: "gmail", name: "Gmail" },
  { brand: "notion", name: "Notion" },
  { brand: "google-drive", name: "Google Drive" },
  { brand: "figma", name: "Figma" },
];
const levels = [
  ["Off", "nothing"],
  ["Read", "read"],
  ["Read & write", "read & write"],
] as const;
type Access = (typeof levels)[number][0];

/** Say what it does in a sentence, and Koda sets up the rest. These are a few ways to say it. */
const jobs = [
  "Reviews pull requests, carefully and kindly",
  "Watches what rivals charge and tells us on Slack",
  "Writes the release notes every Friday",
  "Sorts new bugs and asks who should take them",
];

/** What a sentence asks for. In the app a model reads it; here a few words do. */
const hints: { words: RegExp; role?: string; skill?: string; access?: Record<string, Access> }[] = [
  { words: /review|pull request|code/i, role: "Reviewer", skill: "Code review" },
  { words: /rival|competitor|price|charge|market/i, role: "Market watch", skill: "Rival watch" },
  { words: /release|notes|changelog/i, role: "Release notes", skill: "Release notes", access: { Notion: "Read & write" } },
  { words: /bug|issue|triage/i, role: "Bug triage", skill: "Bug triage", access: { Slack: "Read" } },
  { words: /launch|ship/i, role: "Launch manager", skill: "Launch list" },
  { words: /week|recap|report|digest/i, skill: "Weekly recap" },
  { words: /slack|tell|ask|post/i, access: { Slack: "Read & write" } },
  { words: /mail/i, access: { Gmail: "Read" } },
  { words: /design|figma|poster/i, role: "Design", access: { Figma: "Read" } },
  { words: /doc|drive|sheet/i, access: { "Google Drive": "Read" } },
];

const tabs = ["Job", "Look", "Brain", "Abilities"] as const;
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
  const [tab, setTab] = useState<Tab>("Job");
  const [name, setName] = useState("Pip");
  const [role, setRole] = useState("Release notes");
  const [does, setDoes] = useState(jobs[2]!);
  const [spec, setSpec] = useState<MascotSpec>({ seed: "pip", shape: "cloud", hue: "honey", accessory: "cap" });
  const [model, setModel] = useState(models[0]!);
  const [effort, setEffort] = useState<Effort>(models[0]!.start ?? "medium");
  const [access, setAccess] = useState<Record<string, Access>>({ Notion: "Read & write" });
  const [learned, setLearned] = useState<string[]>(["Release notes"]);
  // After a change of effort it thinks for as long as the new level takes.
  const [pondering, setPondering] = useState(false);
  const pondered = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pondered.current), []);
  const [reaction, setReaction] = useState<MascotReaction>();
  const teammate = useTeammate();
  const wide = useWide();
  const reduced = useReducedMotion();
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
    if (teammate.does !== undefined) setDoes(teammate.does);
  }, [teammate]);

  const known = name.trim();
  const greeting = useTyped(
    known ? `Hi, I'm ${known}!` : "Hi! What is my name?",
  );
  const sentence = does.trim().replace(/[.!]+$/, "");
  const written = useTyped(
    sentence
      ? `You are ${known || "Pip"}. Your job: ${sentence[0]!.toLowerCase()}${sentence.slice(1)}. Say where each fact comes from, and ask before anything leaves the team.`
      : "",
  );
  const connected = tools.filter((tool) => (access[tool.name] ?? "Off") !== "Off");
  const draft: Teammate = { name: known || "Pip", role: role.trim(), spec, model: model.id, effort, access, skills: learned, does: does.trim() };
  const joined = teammate !== null && JSON.stringify({ ...teammate, spec: { ...teammate.spec } }) === JSON.stringify(draft);

  const react = (kind: MascotReaction["kind"]) => setReaction((r) => ({ kind, key: Number(r?.key ?? 0) + 1 }));
  const change = (part: Partial<MascotSpec>) => {
    setSpec((s) => ({ ...s, ...part }));
    react("curious");
  };
  /** One sentence fills in the rest of the form, and every part of it can still be changed. */
  const describe = (sentence: string) => {
    setDoes(sentence);
    const asked = hints.filter((hint) => hint.words.test(sentence));
    if (!asked.length) return;
    setRole(asked.find((hint) => hint.role)?.role ?? role);
    setLearned([...new Set(asked.flatMap((hint) => hint.skill ?? []))]);
    setAccess(Object.assign({}, ...asked.map((hint) => hint.access)));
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
      for (const t of ["Look", "Brain", "Abilities", "Job"]) {
        await act.press(`#maker-tab-${t}`);
        await act.wait(1600);
      }
      return;
    }
    await act.press('[data-job="1"]');
    act.say("One sentence is enough");
    await act.wait(2200);
    await act.press("#maker-tab-Look");
    await act.wait(300);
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
    await act.press('[data-skill="Launch list"]');
    await act.wait(300);
    await act.press('[data-skill="Weekly recap"]');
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
      title="Make a teammate"
    >
      <Show who="pixel" doing="making someone" script={script} perch className="mt-6 max-sm:mt-16">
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
            {model.efforts.length ? <span className="text-fg-muted">{effortNames[effort]}</span> : null}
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
                {t === tab ? (
                  <motion.i layoutId={reduced ? undefined : "maker-tab"} className="tabs-thumb" transition={{ type: "spring", stiffness: 520, damping: 42 }} style={{ borderRadius: 999 }} />
                ) : null}
                <span>{t}</span>
              </button>
            ))}
          </div>

          <div id="maker-panel" role="tabpanel" aria-labelledby={`maker-tab-${tab}`} className="maker-controls">
            {tab === "Job" ? (
              <>
                <div>
                  <label htmlFor="maker-does" className="maker-legend">
                    What it does
                  </label>
                  <textarea
                    id="maker-does"
                    className="maker-does"
                    rows={2}
                    maxLength={120}
                    value={does}
                    placeholder="Say it in one sentence"
                    onChange={(event) => describe(event.target.value)}
                  />
                  <div className="maker-jobs" role="group" aria-label="Ideas">
                    {jobs.map((job, i) => (
                      <button
                        key={job}
                        type="button"
                        data-job={i}
                        aria-pressed={does === job}
                        onClick={() => {
                          describe(job);
                          react("nod");
                        }}
                      >
                        {job}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="maker-legend">Koda sets up the rest</p>
                  <dl className="maker-rest">
                    <div>
                      <dt>Instructions</dt>
                      <dd className="maker-written">{written.shown || " "}</dd>
                    </div>
                    {(
                      [
                        ["Model", "Brain", <><BrandLogo key="logo" brand={model.brand} size={18} /> {model.name}</>],
                        ["Tools", "Abilities", connected.length ? connected.map((tool) => <BrandLogo key={tool.name} brand={tool.brand} size={18} />) : "None yet"],
                        ["Skills", "Abilities", learned.join(", ") || "None yet"],
                      ] as const
                    ).map(([what, where, value]) => (
                      <div key={what}>
                        <dt>{what}</dt>
                        <dd>
                          <button type="button" onClick={() => { setTab(where); focusLater(ref.current, `#maker-tab-${where}`); }}>
                            <span className="sr-only">Change the {what.toLowerCase()}: </span>
                            {value}
                            <ChevronRight className="size-4 text-fg-muted" aria-hidden />
                          </button>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </>
            ) : null}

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
                    {mascotHues.map((hue) => (
                      <label key={hue} className="maker-option maker-swatch" title={label(hue)}>
                        <input type="radio" name="hue" checked={spec.hue === hue} onChange={() => change({ hue })} aria-label={label(hue)} />
                        <Plush parts={dyes[hue]!.parts} box={dyes[hue]!.box} width={34} seed={hue} />
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>One accessory</legend>
                  <div className="maker-options">
                    {mascotAccessories.map((accessory) => (
                      <label key={accessory} className="maker-option" title={label(accessory)}>
                        <input type="radio" name="accessory" checked={spec.accessory === accessory} onChange={() => change({ accessory })} aria-label={label(accessory)} />
                        {near ? <Option spec={{ seed: "option", shape: "circle", hue: spec.hue, accessory }} /> : null}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : null}

            {tab === "Brain" ? (
              <>
                <fieldset>
                  <legend className="sr-only">Model</legend>
                  <div className="maker-models">
                    {models.map((m) => (
                      <label key={m.id} className="maker-model" data-model={m.id}>
                        <input type="radio" name="model" checked={m.id === model.id} onChange={() => chooseModel(m)} />
                        {m.id === model.id ? (
                          <motion.span className="maker-there" layoutId={reduced ? undefined : "maker-there"} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
                            <Mascot spec={spec} size={48} animated={false} extras={false} />
                          </motion.span>
                        ) : null}
                        <BrandLogo brand={m.brand} size={24} />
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
                      <span className="think-walker" aria-hidden>
                        <Mascot spec={spec} size={50} mood="working" extras={false} />
                      </span>
                      {paths[effort].map((step) => (
                        <li key={step} data-answer={step === "Answer" || undefined}>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : (
                  <p className="text-[17px] text-fg-secondary">No effort to set. It runs on your own machine.</p>
                )}
              </>
            ) : null}

            {tab === "Abilities" ? (
              <>
              <fieldset>
                <legend>Knows from day one</legend>
                <div className="maker-skills">
                  {skills.map(({ name: skill, icon: Icon }) => (
                    <button key={skill} type="button" className="badge" data-skill={skill} aria-pressed={learned.includes(skill)} onClick={() => teach(skill)}>
                      <span>
                        <Plush parts={patches[skill]!.parts} box={patches[skill]!.box} width={66} seed={skill} />
                        <Icon className="size-6" strokeWidth={2.2} aria-hidden />
                      </span>
                      {skill}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>May touch</legend>
                <ul className="maker-access">
                  {tools.map((tool) => {
                    const value = access[tool.name] ?? "Off";
                    return (
                      <li key={tool.name}>
                        <BrandLogo brand={tool.brand} size={24} />
                        <span className="font-semibold">{tool.name}</span>
                        <Words
                          label={tool.name}
                          options={levels}
                          value={value}
                          onChange={(level) => {
                            setAccess((a) => ({ ...a, [tool.name]: level }));
                            react(level === "Off" ? "curious" : "happy");
                          }}
                        />
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
              </>
            ) : null}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <button type="button" className="btn btn-primary" data-join onClick={join} aria-disabled={joined}>
              {joined ? `${draft.name} is on the team` : teammate ? `Update ${teammate.name}` : "Add to the team"}
            </button>
            <button type="button" className="btn btn-quiet" onClick={surprise}>
              Surprise me
            </button>
            {teammate ? (
              <button type="button" className="link text-sm" onClick={() => { setTeammate(null); focusLater(ref.current, "[data-join]"); }}>
                Say goodbye to {teammate.name}
              </button>
            ) : null}
          </div>
          <p className="mt-3 min-h-[1.6em] text-[17px] font-semibold" role="status">
            {teammate ? "Look down." : ""}
          </p>
        </div>
      </div>
      </Show>
    </Section>
  );
}
