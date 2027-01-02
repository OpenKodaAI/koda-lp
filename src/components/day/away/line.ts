/**
 * The line between the computer and the phone: a length of yarn over whatever stands in between. It hangs
 * and swings like one, carries letters that nobody on the way can read, and goes back to sleep when still.
 *
 * It is plain DOM on purpose. Drawing it through React would render the whole scene for every frame.
 */
export type Way = "wifi" | "tailscale" | "tunnel" | "relay";

interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Letter {
  node: HTMLElement;
  text: string;
  /** To the phone, or home from it. */
  out: boolean;
  began: number;
  handed: boolean;
  done: () => void;
}

export interface Line {
  /** Over what it goes. */
  route(way: Way): void;
  /** In the phone, or lying in the grass. */
  plug(on: boolean): void;
  /** Settles when the letter has arrived. */
  send(text: string, out: boolean, hue?: string): Promise<void>;
  place(): void;
  stop(): void;
}

const STEP = 1 / 120;
const TRIP = 2100;
/** How long the relay holds a letter. */
const HAND = 420;
const NOISE = "0123456789abcdef#$%&*+=?/<>";
const SPANS = 4;

const between = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** What a letter looks like on the way: readable at both ends, and only there. */
function cipher(text: string, t: number): string {
  const closed = Math.min(1, t / 0.2) - Math.max(0, (t - 0.84) / 0.16);
  const count = Math.round(text.length * Math.max(0, closed));
  return Array.from(text, (letter, i) => (i < count ? NOISE[Math.floor(Math.random() * NOISE.length)] : letter)).join("");
}

export function createLine({
  stage,
  outside,
  inside,
  end,
  mail,
  still,
  onHand,
}: {
  stage: HTMLElement;
  /** The yarn, and its twist over it. */
  outside: SVGPathElement[];
  /** What goes through the mound. */
  inside: SVGPathElement;
  /** What sits at the loose end. */
  end: HTMLElement;
  mail: HTMLElement;
  /** Reduced motion: draw where things end up, and deliver at once. */
  still: boolean;
  onHand: () => void;
}): Line {
  const at = (name: string) => {
    const mark = stage.querySelector<HTMLElement>(`[data-at="${name}"]`);
    return mark ? { x: mark.offsetLeft, y: mark.offsetTop } : { x: 0, y: 0 };
  };

  let way: Way = "tailscale";
  let plugged = false;
  let frame = 0;
  let before = 0;
  let owed = 0;
  let noise = 0;
  const letters = new Set<Letter>();
  const ends: Body[] = [];
  const middles: Body[] = [];
  let goals: { x: number; y: number }[] = [];
  let sags: number[] = [];

  const aim = () => {
    const from = at("computer");
    const to = at(plugged ? "phone" : "loose");
    const slack = plugged ? 1 : 1.7;
    const wide = Math.abs(to.x - from.x) / 950;
    if (way === "wifi") {
      // One long curve, cut in four so that it can become any of the others.
      const drop = plugged ? 150 * Math.max(0.5, wide) : 210 * Math.max(0.5, wide);
      const point = (t: number) => ({ x: between(from.x, to.x, t), y: between(from.y, to.y, t) + 4 * drop * t * (1 - t) });
      goals = [0, 0.25, 0.5, 0.75, 1].map(point);
      sags = [drop / 4, drop / 4, drop / 4, drop / 4];
    } else {
      const marks = { tailscale: ["pole-1", "pole-2", "pole-3"], tunnel: ["in", "deep", "out"], relay: ["pole-1", "relay", "pole-3"] }[way];
      goals = [from, ...marks.map(at), to];
      const long = 38 * Math.max(0.55, Math.min(1, wide * 1.15));
      sags = way === "tunnel" ? [long * 1.1, 0, 0, long * 1.2 * slack] : [long * 1.2, long, long, long * slack];
    }
    if (!ends.length || still) {
      goals.forEach((goal, i) => (ends[i] = { ...goal, vx: 0, vy: 0 }));
      for (let i = 0; i < SPANS; i++) middles[i] = { ...rest(i), vx: 0, vy: 0 };
    }
    wake();
  };

  /** Where the middle of a span hangs when nothing moves. */
  const rest = (i: number, weight = 0) => ({
    x: (ends[i]!.x + ends[i + 1]!.x) / 2,
    y: (ends[i]!.y + ends[i + 1]!.y) / 2 + sags[i]! + weight,
  });

  const pull = (body: Body, goal: { x: number; y: number }, stiff: number, damp: number) => {
    body.vx += (stiff * (goal.x - body.x) - damp * body.vx) * STEP;
    body.vy += (stiff * (goal.y - body.y) - damp * body.vy) * STEP;
    body.x += body.vx * STEP;
    body.y += body.vy * STEP;
  };

  const curve = (i: number) => {
    const a = ends[i]!;
    const b = ends[i + 1]!;
    const m = middles[i]!;
    return { a, b, c: { x: 2 * m.x - (a.x + b.x) / 2, y: 2 * m.y - (a.y + b.y) / 2 } };
  };

  const point = (u: number) => {
    const i = Math.min(SPANS - 1, Math.floor(u));
    const t = u - i;
    const { a, b, c } = curve(i);
    const q = 1 - t;
    return { x: q * q * a.x + 2 * q * t * c.x + t * t * b.x, y: q * q * a.y + 2 * q * t * c.y + t * t * b.y };
  };

  /** How far along the line a letter is, from 0 to 4. The relay keeps it for a moment. */
  const along = (letter: Letter, now: number) => {
    const gone = now - letter.began;
    const pause = way === "relay" ? HAND : 0;
    const half = TRIP / 2;
    let t = gone / TRIP;
    if (pause) t = gone < half ? gone / TRIP : gone < half + pause ? 0.5 : (gone - pause) / TRIP;
    if (pause && !letter.handed && gone > half) {
      letter.handed = true;
      onHand();
    }
    t = Math.min(1, t);
    const eased = pause ? (t < 0.5 ? ease(t * 2) / 2 : 0.5 + ease((t - 0.5) * 2) / 2) : ease(t);
    return { t, u: (letter.out ? eased : 1 - eased) * SPANS };
  };

  const draw = () => {
    let open = "";
    let hidden = "";
    for (let i = 0; i < SPANS; i++) {
      const { a, b, c } = curve(i);
      const piece = `Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      const start = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}`;
      if (way === "tunnel" && (i === 1 || i === 2)) hidden += (i === 1 ? start : "") + piece;
      else open += (i === 0 || (way === "tunnel" && i === 3) ? start : "") + piece;
    }
    for (const path of outside) path.setAttribute("d", open);
    inside.setAttribute("d", hidden);
    const last = ends[SPANS]!;
    end.style.transform = `translate(${last.x.toFixed(1)}px, ${last.y.toFixed(1)}px)`;
  };

  const tick = (now: number) => {
    frame = 0;
    owed = Math.min(0.05, owed + (now - before) / 1000);
    before = now;
    const loads = new Array<number>(SPANS).fill(0);
    const places = new Map<Letter, { t: number; u: number }>();
    for (const letter of letters) {
      const place = along(letter, now);
      places.set(letter, place);
      const i = Math.min(SPANS - 1, Math.floor(place.u));
      const t = place.u - i;
      loads[i]! += 64 * t * (1 - t);
    }
    while (owed > STEP) {
      owed -= STEP;
      ends.forEach((body, i) => pull(body, goals[i]!, i === SPANS ? 90 : 130, i === SPANS ? 13 : 17));
      middles.forEach((body, i) => pull(body, rest(i, loads[i]), 74, 4.6));
    }
    draw();

    const flip = now - noise > 60;
    if (flip) noise = now;
    for (const [letter, { t, u }] of places) {
      const p = point(u);
      const buried = way === "tunnel" && u > 1.06 && u < 2.94;
      // What is closer to you is larger.
      const size = between(0.84, 1, u / SPANS) * Math.min(1, 0.3 + t * 9, 0.3 + (1 - t) * 9);
      letter.node.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 2).toFixed(1)}px) translate(-50%, -50%) scale(${size.toFixed(3)})`;
      letter.node.style.opacity = buried ? "0.16" : "1";
      if (flip) letter.node.textContent = cipher(letter.text, t);
      if (t >= 1) {
        letters.delete(letter);
        letter.node.remove();
        letter.done();
      }
    }

    const moving =
      letters.size > 0 ||
      ends.some((body, i) => Math.abs(body.vx) + Math.abs(body.vy) > 2 || Math.hypot(body.x - goals[i]!.x, body.y - goals[i]!.y) > 0.5) ||
      middles.some((body) => Math.abs(body.vx) + Math.abs(body.vy) > 2);
    if (moving) frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (!ends.length) return;
    if (still) return draw();
    if (frame) return;
    before = performance.now();
    owed = 0;
    frame = requestAnimationFrame(tick);
  };

  return {
    route(next) {
      way = next;
      aim();
    },
    plug(on) {
      plugged = on;
      aim();
    },
    send(text, out, hue) {
      if (still) return Promise.resolve();
      return new Promise((done) => {
        const node = document.createElement("span");
        node.textContent = text;
        if (hue) node.style.setProperty("--from", hue);
        mail.append(node);
        letters.add({ node, text, out, began: performance.now(), handed: false, done });
        wake();
      });
    },
    place: aim,
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const letter of letters) letter.node.remove();
      letters.clear();
    },
  };
}
