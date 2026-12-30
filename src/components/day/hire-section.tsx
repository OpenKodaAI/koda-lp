"use client";

import { memo, useRef, useState, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import { Dices, UserPlus } from "lucide-react";
import { mascotAccessories } from "@/koda/mascots/catalog";
import { mascotHueColor, mascotHues, mascotPalette } from "@/koda/mascots/color";
import { Mascot, type MascotReaction } from "@/koda/mascots/Mascot";
import { mascotShapes } from "@/koda/mascots/shapes";
import type { MascotSpec } from "@/koda/mascots/types";
import { Section } from "./section";
import { setTeammate, useTeammate } from "./store";

const names = ["Pip", "Moss", "Otto", "Lumen", "Biscuit", "Tofu", "Wren", "Miso", "Clover", "Figo", "Zuca", "Bento"];
const roles = ["Release manager", "Data analyst", "Support triage", "Translator", "Bug hunter", "Meeting notes", "Growth", "Security review"];

const labels: Record<string, string> = {
  none: "Nothing",
  tophat: "Top hat",
  bowtie: "Bow tie",
};
const label = (id: string) => labels[id] ?? id[0]!.toUpperCase() + id.slice(1);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

const Option = memo(function Option({ spec }: { spec: MascotSpec }) {
  return <Mascot spec={spec} size={52} animated={false} extras={false} />;
});

export function HireSection() {
  const [name, setName] = useState("Pip");
  const [role, setRole] = useState("Release manager");
  const [spec, setSpec] = useState<MascotSpec>({ seed: "pip", shape: "cloud", hue: "honey", accessory: "cap" });
  const [reaction, setReaction] = useState<MascotReaction>();
  const teammate = useTeammate();
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: "600px" });

  const react = (kind: MascotReaction["kind"]) => setReaction((r) => ({ kind, key: Number(r?.key ?? 0) + 1 }));
  const change = (part: Partial<MascotSpec>) => {
    setSpec((s) => ({ ...s, ...part }));
    react("curious");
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
    setTeammate({ name: name.trim() || "Pip", role: role.trim(), spec });
    react("happy");
  };
  const joined = teammate?.name === (name.trim() || "Pip") && teammate.spec.seed === spec.seed;

  return (
    <Section
      id="hire"
      head="stack"
      title="Make a teammate"
      intro={
        <p>
          In the app this takes about two minutes: a look, a model and how hard it should think, the
          instructions it always follows, then its tools, skills and knowledge. Try the first part
          here, and your agent will stay with the team for the rest of the page.
        </p>
      }
    >
      <div ref={ref} className="maker">
        <div className="maker-stage" style={{ "--halo": mascotHueColor(spec.hue, { l: 0.8, c: 0.12, alpha: 0.5 }) } as CSSProperties}>
          <Mascot spec={spec} mood={joined ? "success" : "idle"} size={300} reaction={reaction} className="maker-koda" />
          <label className="sr-only" htmlFor="maker-name">
            Name
          </label>
          <input
            id="maker-name"
            className="maker-name"
            value={name}
            maxLength={14}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setName(event.target.value)}
          />
          <label className="sr-only" htmlFor="maker-role">
            Role
          </label>
          <input
            id="maker-role"
            className="maker-role"
            value={role}
            maxLength={32}
            autoComplete="off"
            onChange={(event) => setRole(event.target.value)}
          />
        </div>

        <div className="maker-controls">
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
                  <input
                    type="radio"
                    name="accessory"
                    checked={spec.accessory === accessory}
                    onChange={() => change({ accessory })}
                    aria-label={label(accessory)}
                  />
                  {near ? <Option spec={{ seed: "option", shape: "circle", hue: "fog", accessory }} /> : null}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="button" className="btn btn-primary" onClick={join} disabled={joined}>
              <UserPlus className="size-4" aria-hidden />
              {joined ? `${teammate.name} is on the team` : "Add to the team"}
            </button>
            <button type="button" className="btn btn-quiet" onClick={surprise}>
              <Dices className="size-4" aria-hidden />
              Surprise me
            </button>
            {teammate ? (
              <button type="button" className="link text-sm" onClick={() => setTeammate(null)}>
                Say goodbye to {teammate.name}
              </button>
            ) : null}
          </div>
          <p className="text-sm text-fg-muted" role="status">
            {teammate
              ? `Look down: ${teammate.name} is standing on the status bar, and will be there next time too.`
              : `${mascotShapes.length} bodies, ${mascotHues.length} coats and ${mascotAccessories.length - 1} accessories, all drawn in code. No two seeds grow the same fur.`}
          </p>
        </div>
      </div>
    </Section>
  );
}
