"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { mascotHueColor } from "@/koda/mascots/color";
import { Mascot } from "@/koda/mascots/Mascot";
import { Rail } from "@/koda/plush/rail";
import { agent } from "@/koda/team";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import "./show.css";

/** What a script can do. Every step stops the script when the visitor takes over. */
export interface Act {
  /** Time passes, unless the visitor's pointer is moving here or the section is out of view. */
  wait(ms: number): Promise<void>;
  /** The guide's pointer travels to something. */
  point(selector: string): Promise<void>;
  /** It travels there and presses it, with a real click. */
  press(selector: string): Promise<void>;
  /** A few words next to the pointer, until the next step that moves it. */
  say(text: string): void;
  /** Calls `write` with a text that grows letter by letter. */
  type(text: string, write: (text: string) => void): Promise<void>;
  /** The pointer leaves. */
  rest(): void;
}

type Phase = "waiting" | "playing" | "yours" | "over";

class Stopped extends Error {}

/**
 * A section that shows itself. When it is in the middle of the window an agent takes a pointer and
 * uses it, like someone sharing the screen. Moving the mouse over it holds the show, touching
 * anything hands it over for good, and the button above starts it again.
 *
 * Scripts only do what an agent may do: they look around and set things up. Approving is yours.
 */
export function Show({
  who,
  name = agent(who).name,
  doing,
  script,
  onTake,
  rounds = 1,
  perch,
  className,
  children,
}: {
  /** The agent holding the pointer. */
  who: string;
  name?: string;
  /** After the name: "Pixel is …". */
  doing: string;
  /** Nothing: the section waits to be touched, without a button. */
  script?: (act: Act) => Promise<void>;
  /** The visitor took over: undo anything that was only for show. */
  onTake?: () => void;
  rounds?: number;
  /** Nothing in the scene to stand on: they bring a little shelf. */
  perch?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("waiting");
  const [bubble, setBubble] = useState("");
  const [visible, setVisible] = useState(false);
  const [down, setDown] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const { spec } = agent(who);

  const latest = useRef({ script, onTake });
  useEffect(() => {
    latest.current = { script, onTake };
  });

  /** One run of the script. Replacing it stops the one before. */
  const run = useRef({ id: 0, held: false, seen: false });
  const playingNow = useRef(false);

  const stop = useCallback(() => {
    run.current.id++;
    setVisible(false);
    setBubble("");
    setDown(false);
  }, []);

  const start = useCallback(async () => {
    const node = root.current;
    if (!node) return;
    const id = ++run.current.id;
    const alive = () => {
      if (run.current.id !== id) throw new Stopped();
    };
    const wait = async (ms: number) => {
      // Counted in small ticks so that a held show really stands still.
      for (let left = ms; left > 0; ) {
        await new Promise((resolve) => setTimeout(resolve, Math.min(60, left)));
        alive();
        if (!run.current.held && run.current.seen) left -= 60;
      }
    };
    const find = (selector: string) => {
      const target = node.querySelector<HTMLElement>(selector);
      return target && target.getClientRects().length ? target : null;
    };
    const point = async (selector: string) => {
      const target = find(selector);
      if (!target) return;
      setBubble("");
      const box = target.getBoundingClientRect();
      const frame = node.getBoundingClientRect();
      const to = { x: box.left - frame.left + Math.min(box.width * 0.6, box.width - 6), y: box.top - frame.top + box.height * 0.62 };
      setVisible(true);
      const far = Math.hypot(to.x - x.get(), to.y - y.get());
      const move = { duration: Math.min(0.95, 0.35 + far / 900), ease: [0.3, 0.1, 0.2, 1] as const };
      animate(x, to.x, move);
      animate(y, to.y, { ...move, ease: [0.45, 0.05, 0.3, 1] as const });
      await wait(move.duration * 1000 + 40);
    };
    const act: Act = {
      wait,
      point,
      async press(selector) {
        await point(selector);
        const target = find(selector);
        if (!target) return;
        setDown(true);
        await wait(140);
        // The control inside a label, so that a show never takes the visitor's keyboard focus.
        (target.querySelector<HTMLElement>(":scope > input") ?? target).click();
        setDown(false);
        await wait(120);
      },
      say: setBubble,
      async type(text, write) {
        for (let i = 1; i <= text.length; i++) {
          write(text.slice(0, i));
          await wait(text[i - 1] === " " ? 90 : 60);
        }
      },
      rest: () => {
        setVisible(false);
        setBubble("");
      },
    };
    // It comes in from the button that names it.
    x.set(node.clientWidth - 40);
    y.set(-24);
    setPhase("playing");
    playingNow.current = true;
    try {
      await wait(700);
      for (let round = 0; round < rounds; round++) {
        await latest.current.script?.(act);
        act.rest();
        if (round < rounds - 1) await wait(2600);
      }
      playingNow.current = false;
      setPhase("over");
    } catch (error) {
      if (!(error instanceof Stopped)) throw error;
    }
  }, [rounds, x, y]);

  // Plays once, the first time the section reaches the middle of the window.
  const begun = useRef(false);
  const ready = Boolean(script) && !reduced;
  useEffect(() => {
    const node = root.current;
    if (!node || !ready) return;
    const view = new IntersectionObserver(
      ([entry]) => {
        run.current.seen = Boolean(entry?.isIntersecting);
        if (run.current.seen && !begun.current) {
          begun.current = true;
          void start();
        }
      },
      { rootMargin: "-28% 0px -28% 0px" },
    );
    view.observe(node);
    return () => {
      view.disconnect();
      // A second mount (development) plays it again.
      begun.current = false;
      stop();
    };
  }, [ready, start, stop]);

  // The visitor: a moving mouse holds the show, a press or a key takes it over.
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let timer: ReturnType<typeof setTimeout>;
    const hold = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || (!event.movementX && !event.movementY)) return;
      run.current.held = true;
      node.dataset.held = "";
      clearTimeout(timer);
      timer = setTimeout(release, 1800);
    };
    const release = () => {
      run.current.held = false;
      delete node.dataset.held;
    };
    const take = (event: Event) => {
      if (!event.isTrusted || (event.target as HTMLElement).closest("[data-show]")) return;
      if (event instanceof KeyboardEvent && (event.key === "Tab" || event.key === "Shift")) return;
      begun.current = true;
      if (playingNow.current) latest.current.onTake?.();
      playingNow.current = false;
      setPhase((now) => (now === "over" ? now : "yours"));
      stop();
    };
    node.addEventListener("pointermove", hold);
    node.addEventListener("pointerdown", take);
    node.addEventListener("keydown", take);
    return () => {
      clearTimeout(timer);
      node.removeEventListener("pointermove", hold);
      node.removeEventListener("pointerdown", take);
      node.removeEventListener("keydown", take);
    };
  }, [stop]);

  const playing = phase === "playing";
  const toggle = () => {
    begun.current = true;
    run.current.held = false;
    run.current.seen = true;
    if (playing) {
      stop();
      playingNow.current = false;
      latest.current.onTake?.();
      setPhase("yours");
    } else void start();
  };

  return (
    <div ref={root} className={cn("show", className)} style={{ "--guide": mascotHueColor(spec.hue, { l: 0.5, c: 0.14 }) } as CSSProperties}>
      {children}
      {reduced || !script ? null : (
        <button type="button" data-show className="presenter" data-playing={playing} onClick={toggle}>
          <span>
            {playing ? `${name} is ${doing}` : null}
            <u>{playing ? "Stop" : phase === "over" ? "Show me again" : `Let ${name} show you`}</u>
          </span>
          <Mascot spec={spec} mood={playing ? "speaking" : "idle"} size={58} extras={false} />
          {perch ? <Rail className="presenter-shelf" height={12} /> : null}
        </button>
      )}
      <motion.span className="guide" data-on={visible} data-down={down} style={{ x, y }} aria-hidden>
        <svg viewBox="0 0 20 22" width="20" height="22">
          <path d="M2 1.6 L2.9 17.6 L7.2 13.6 L10.2 20.2 L13.4 18.8 L10.4 12.3 L16.4 11.8 Z" />
        </svg>
        <span className="guide-name">{bubble || name}</span>
      </motion.span>
    </div>
  );
}
