"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Brain, FolderOpen, KeyRound, MessageSquare, OctagonX, Send } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Mascot } from "@/koda/mascots/Mascot";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { Section } from "./section";
import { Show, type Act } from "./show";
import { did, useDeeds } from "./store";
import "./keep.css";

type Place = "cabinet" | "safe" | "shelf" | "model" | "out";

const order: Place[] = ["cabinet", "safe", "shelf", "model", "out"];

/** What a day leaves behind, and where Koda puts it (docs/spec/logic/L02-storage.md). */
const things = [
  { id: "talk", icon: MessageSquare, name: "Conversations", place: "cabinet", says: "Every message goes in one SQLite file on your computer. Back it up, move it, open it with anything." },
  { id: "memory", icon: Brain, name: "What they remember", place: "cabinet", says: "Memories are short notes you can read, correct, pin or delete. Nobody else has a copy." },
  { id: "keys", icon: KeyRound, name: "API keys", place: "safe", says: "Encrypted, and locked by the Keychain on macOS or DPAPI on Windows. Agents use a key by its name and never see it." },
  { id: "files", icon: FolderOpen, name: "Files they make", place: "shelf", says: "An ordinary folder called Koda in your home. It is yours: nothing in it is ever cleaned up for you." },
  { id: "ask", icon: Send, name: "A question for a model", place: "out", says: "It goes to the provider you chose, with the context it needs, and to nobody else. There is no Koda server in between." },
] as const satisfies readonly { id: string; icon: typeof Send; name: string; place: Place; says: string }[];

const LOCAL = "With a model on your own computer even the question stays home, unless the agent looks something up on the web.";

export function KeepSection() {
  const [id, setId] = useState<string>("talk");
  const [local, setLocal] = useState(false);
  const { halted } = useDeeds();
  const thing = things.find((t) => t.id === id)!;
  const place: Place = thing.id === "ask" && local ? "model" : thing.place;
  const Icon = thing.icon;

  /** Sage slept all day. Someone has to tidy up. */
  const script = async (act: Act) => {
    setLocal(false);
    for (const t of things) {
      setId(t.id);
      await act.wait(3300);
    }
    await act.press('[data-model-at="local"]');
    await act.wait(3600);
  };

  return (
    <Section
      id="keep"
      title="It is all still here in the morning"
      intro={
        <p>
          No account and no Koda server. What your team says, remembers and makes stays on your computer.
          Pick something and Sage puts it away.
        </p>
      }
    >
      <Show who="sage" doing="putting things away" script={script} className="mt-14">
        <div role="radiogroup" aria-label="Where it is kept" className="things">
          {things.map((t) => (
            <label key={t.id} className={cn(t.id === id && "on")}>
              <input type="radio" name="thing" checked={t.id === id} onChange={() => setId(t.id)} />
              <t.icon className="size-4" strokeWidth={1.75} aria-hidden />
              {t.name}
            </label>
          ))}
        </div>

        <div className="room-home" style={{ "--place": order.indexOf(place) } as CSSProperties} aria-hidden>
          <div className="porter">
            <span key={id} className="porter-load">
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            <Mascot spec={agent("sage").spec} mood={halted ? "idle" : "working"} size={112} extras={false} />
          </div>
          <ul>
            <li data-on={place === "cabinet"}>
              <span className="cabinet">
                <i />
                <i />
                <i />
              </span>
              <b>koda.db</b>
            </li>
            <li data-on={place === "safe"}>
              <span className="safe">
                <i />
              </span>
              <b>Vault</b>
            </li>
            <li data-on={place === "shelf"}>
              <span className="shelf">
                {[38, 52, 44, 58, 34, 50, 42].map((h, i) => (
                  <i key={i} style={{ height: h }} />
                ))}
              </span>
              <b>~/Koda</b>
            </li>
            <li data-on={place === "model"} data-off={!local || undefined}>
              <span className="tower">
                <BrandLogo brand="ollama" size={26} />
              </span>
              <b>A local model</b>
            </li>
            <li className="outside" data-on={place === "out"} data-off={local || undefined}>
              <span className="providers">
                <BrandLogo brand="claude" size={24} />
                <BrandLogo brand="openai" size={24} />
                <BrandLogo brand="gemini" size={24} />
              </span>
              <b>The provider you chose</b>
            </li>
          </ul>
          <span className="front-door" data-open={place === "out"} />
        </div>

        <div className="keep-foot">
          <p aria-live="polite">{thing.id === "ask" && local ? LOCAL : thing.says}</p>
          <span role="radiogroup" aria-label="Where the model runs" className="segmented">
            {[
              ["cloud", "Model in the cloud"],
              ["local", "Model at home"],
            ].map(([at, label]) => (
              <label key={at} data-model-at={at} className={cn((at === "local") === local && "on")}>
                <input
                  type="radio"
                  name="model-at"
                  checked={(at === "local") === local}
                  onChange={() => {
                    setLocal(at === "local");
                    setId("ask");
                  }}
                />
                {label}
              </label>
            ))}
          </span>
        </div>
      </Show>

      <div className="halt" data-on={halted}>
        <button type="button" className="btn btn-quiet" aria-pressed={halted} onClick={() => did({ halted: !halted })}>
          <OctagonX className="size-4 text-danger" aria-hidden />
          {halted ? "Let them go on" : "Stop everything"}
        </button>
        <p role="status">
          {halted
            ? "Everyone stopped. Look at the status bar: nothing runs, and nothing starts again until you say so."
            : "One switch pauses every run, kills every command and lets nothing new start."}
        </p>
      </div>
      <p className="mt-6 text-[15px] text-fg-muted">
        The whole story, folder by folder, is in{" "}
        <Link className="link" href="/docs/safety/data">
          Your data and secrets
        </Link>
        .
      </p>
    </Section>
  );
}
