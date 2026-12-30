"use client";

import { useState, type CSSProperties } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Mascot } from "@/koda/mascots/Mascot";
import { door, type ThingName } from "@/koda/plush/objects";
import { Plush } from "@/koda/plush/plush";
import { Rail } from "@/koda/plush/rail";
import { Thing } from "@/koda/plush/thing";
import { agent } from "@/koda/team";
import { useWide } from "@/lib/use-wide";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds } from "./store";
import { Words } from "./words";
import "./keep.css";

type Place = "cabinet" | "safe" | "shelf" | "model" | "out";

/** Where each piece of furniture stands, in hundredths of the floor. */
const spots: Record<Place, number> = { cabinet: 9, safe: 27, shelf: 43, model: 59, out: 86 };

/** What a day leaves behind, and where Koda puts it (docs/spec/logic/L02-storage.md). */
const items: { id: string; thing: ThingName; size: number; name: string; place: Place; says: string }[] = [
  { id: "talk", thing: "bubble", size: 66, name: "Conversations", place: "cabinet", says: "One file, on your computer" },
  { id: "memory", thing: "notebook", size: 52, name: "Memories", place: "cabinet", says: "Notes you can read, fix and delete" },
  { id: "keys", thing: "key", size: 72, name: "API keys", place: "safe", says: "Locked. Agents never see them" },
  { id: "files", thing: "paper", size: 50, name: "Their files", place: "shelf", says: "A plain folder that is yours" },
  { id: "ask", thing: "plane", size: 72, name: "Questions", place: "out", says: "To the provider you chose, and nobody else" },
];

const frontDoor = door("coral");

export function KeepSection() {
  const wide = useWide();
  const [id, setId] = useState<string>("talk");
  const [local, setLocal] = useState(false);
  const { halted } = useDeeds();
  const item = items.find((t) => t.id === id)!;
  const place: Place = item.id === "ask" && local ? "model" : item.place;
  const k = wide ? 1 : 0.46;

  /** Sage slept all day. Someone has to tidy up. */
  const script = async (act: Act) => {
    setLocal(false);
    for (const t of items) {
      setId(t.id);
      await act.wait(2900);
    }
    await act.press('[data-model-at="home"]');
    await act.wait(3200);
  };

  return (
    <Section id="keep" title="It is all still here in the morning">
      <Show who="sage" doing="putting things away" script={script} perch className="mt-12 max-sm:mt-20">
        <div className="items" role="radiogroup" aria-label="What is kept, and where">
          {items.map((t) => (
            <label key={t.id} data-on={t.id === id}>
              <input type="radio" name="item" checked={t.id === id} onChange={() => setId(t.id)} />
              <Thing name={t.thing} width={t.size * (wide ? 1 : 0.78)} />
              {t.name}
            </label>
          ))}
        </div>

        <div className="house" style={{ "--to": spots[place] } as CSSProperties}>
          <span className="house-inside" aria-hidden />
          <Rail className="roof" height={wide ? 18 : 11} />
          <Rail className="roof roof-right" height={wide ? 18 : 11} />
          <Thing name="lamp" width={104 * k} className="house-lamp" />

          <span className="spot" style={{ "--x": spots.cabinet } as CSSProperties} data-on={place === "cabinet"}>
            <Thing name="cabinet" width={104 * k} />
          </span>
          <span className="spot" style={{ "--x": spots.safe } as CSSProperties} data-on={place === "safe"}>
            <Thing name="safe" width={126 * k} />
            <i className="dial" />
          </span>
          <span className="spot" style={{ "--x": spots.shelf } as CSSProperties} data-on={place === "shelf"}>
            <Thing name="shelf" width={138 * k} />
          </span>
          <span className="spot" style={{ "--x": spots.model } as CSSProperties} data-on={place === "model"} data-off={!local || undefined}>
            <Thing name="computer" width={112 * k} />
            <span className="spot-logo">
              <BrandLogo brand="ollama" size={34 * k} />
            </span>
          </span>
          <span className="house-door" data-open={place === "out"}>
            <Plush parts={frontDoor.parts} box={frontDoor.box} width={86 * k} seed="front" />
          </span>
          <span className="cloud" data-on={place === "out"}>
            <Thing name="cloud" width={206 * k} />
            <span>
              <BrandLogo brand="claude" size={30 * k} />
              <BrandLogo brand="openai" size={30 * k} />
              <BrandLogo brand="gemini" size={30 * k} />
            </span>
          </span>
          <span className="spot" style={{ "--x": 94 } as CSSProperties}>
            <Thing name="mailbox" width={74 * k} />
          </span>

          <div className="porter">
            <p aria-live="polite">{item.id === "ask" && local ? "It never leaves home" : item.says}</p>
            <span key={id} className="porter-load">
              <Thing name={item.thing} width={item.size * (wide ? 0.72 : 0.5)} />
            </span>
            <Mascot spec={agent("sage").spec} mood={halted ? "idle" : "working"} size={wide ? 112 : 62} extras={false} />
          </div>
        </div>

        <div className="keep-foot">
          <span>
            The model runs{" "}
            <Words
              label="Where the model runs"
              data="model-at"
              options={[
                ["cloud", "in the cloud"],
                ["home", "at home"],
              ]}
              value={local ? "home" : "cloud"}
              onChange={(at) => {
                setLocal(at === "home");
                setId("ask");
              }}
            />
          </span>
          <button type="button" className="stop-all" aria-pressed={halted} onClick={() => did({ halted: !halted })}>
            <span aria-hidden />
            {halted ? "Everyone stopped. Let them go on" : "Stop everyone"}
          </button>
        </div>
      </Show>
    </Section>
  );
}
