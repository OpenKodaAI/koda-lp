import { mascotPalette } from "../mascots/color";
import { seededRandom } from "../mascots/seed";
import type { MascotHue } from "../mascots/types";

/**
 * Koda's fur, for anything. The mascot engine grows fur on eight bodies; this grows the same fur, with the
 * same dyes and the same light, on any closed outline, so a door or a mailbox is made of what the team is
 * made of. Drawn on a canvas once: a still object costs nothing afterwards.
 */
export interface Part {
  /** One closed outline, in the object's own units. */
  d: string;
  hue?: MascotHue;
  /** Felt instead of fur: a flat, soft-edged piece in this colour (panels, holes, buttons). */
  felt?: string;
  /** Lighter or darker than its dye, from -1 to 1. */
  shade?: number;
}

type Point = [number, number];

function outline(d: string, scale: number, step: number): { points: Point[]; normals: Point[] } {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const length = path.getTotalLength();
  const count = Math.max(12, Math.round((length * scale) / step));
  const points = Array.from({ length: count }, (_, i): Point => {
    const p = path.getPointAtLength((i / count) * length);
    return [p.x * scale, p.y * scale];
  });
  let area = 0;
  for (let i = 0; i < count; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % count]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  const side = area > 0 ? 1 : -1;
  const normals = points.map((_, i): Point => {
    const a = points[(i - 1 + count) % count]!;
    const b = points[(i + 1) % count]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(side * (b[1] - a[1])) / l, (-side * (b[0] - a[0])) / l];
  });
  return { points, normals };
}

function polygon(points: Point[]): Path2D {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

function fringe({ points, normals }: ReturnType<typeof outline>, random: () => number, min: number, max: number, inset: number, offset: number): Path2D {
  const path = new Path2D();
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p = points[i]!;
    const q = points[j]!;
    const [nx, ny] = normals[i]!;
    const [mx, my] = normals[j]!;
    const base: Point = [p[0] - nx * inset, p[1] - ny * inset];
    const len = min + random() * (max - min);
    const ax = (nx + mx) / 2;
    const ay = (ny + my) / 2;
    const lean = ((random() - 0.5) * 1.2 + offset) * (max / 3);
    if (i) path.lineTo(...base);
    else path.moveTo(...base);
    path.quadraticCurveTo(
      base[0] + ax * len * 0.55,
      base[1] + ay * len * 0.55,
      (p[0] + q[0]) / 2 + ax * len - ay * lean,
      (p[1] + q[1]) / 2 + ay * len + ax * lean + len * 0.18,
    );
  }
  path.closePath();
  return path;
}

/** A quarter-size picture of the shape, to tell inside from outside without geometry. */
function stencil(shape: Path2D, left: number, top: number, w: number, h: number): (x: number, y: number) => boolean {
  const k = 0.25;
  const sheet = document.createElement("canvas");
  sheet.width = Math.max(1, Math.ceil(w * k));
  sheet.height = Math.max(1, Math.ceil(h * k));
  const ctx = sheet.getContext("2d", { willReadFrequently: true });
  if (!ctx) return () => true;
  ctx.scale(k, k);
  ctx.translate(-left, -top);
  ctx.fill(shape);
  const { data, width, height } = ctx.getImageData(0, 0, sheet.width, sheet.height);
  return (x, y) => {
    const cx = Math.min(width - 1, Math.floor((x - left) * k));
    const cy = Math.min(height - 1, Math.floor((y - top) * k));
    return data[(cy * width + cx) * 4 + 3]! > 127;
  };
}

/** Draws the parts back to front. `scale` is canvas pixels per unit. */
export function drawPlush(canvas: HTMLCanvasElement, parts: Part[], scale: number, seed: string): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  parts.forEach((part, index) => {
    if (part.felt) {
      const shape = polygon(outline(part.d, scale, 2).points);
      ctx.fillStyle = part.felt;
      ctx.fill(shape);
      return;
    }
    const random = seededRandom(`${seed}:${index}`);
    const palette = mascotPalette(part.hue ?? "fog");
    const edge = outline(part.d, scale, 2.1 * dpr);
    const coarse = outline(part.d, scale, 2.9 * dpr);
    const body = polygon(edge.points);
    const xs = edge.points.map((p) => p[0]);
    const ys = edge.points.map((p) => p[1]);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const w = Math.max(...xs) - left;
    const h = Math.max(...ys) - top;
    // Small things have short fur.
    const k = Math.min(1, Math.max(0.42, Math.min(w, h) / dpr / 110)) * dpr;

    ctx.fillStyle = palette.deep;
    ctx.fill(fringe(coarse, random, 3.4 * k, 6.6 * k, 4 * k, 0.4));

    const reach = Math.max(w, h * 0.7) * 0.95;
    const lit = ctx.createRadialGradient(left + w * 0.36, top + Math.min(h * 0.2, w * 0.3), 0, left + w * 0.4, top + Math.min(h * 0.24, w * 0.36), reach);
    lit.addColorStop(0, palette.light);
    lit.addColorStop(0.42, palette.base);
    lit.addColorStop(1, palette.dark);
    ctx.fillStyle = lit;
    ctx.fill(body);
    ctx.fill(fringe(edge, random, 1.8 * k, 4.4 * k, 4 * k, -0.3));

    // Which points are on the body: asked thousands of times, so it is looked up in a small stencil.
    const inside = stencil(body, left, top, w, h);
    const strands = (count: number, colour: string, width: number, alpha: number) => {
      const path = new Path2D();
      const cx = left + w / 2;
      const cy = top + h / 2;
      for (let tries = 0, drawn = 0; drawn < count && tries < count * 3; tries++) {
        const x = left + random() * w;
        const y = top + random() * h;
        if (!inside(x, y)) continue;
        drawn++;
        const ox = (x - cx) / (w / 2);
        const oy = (y - cy) / (h / 2);
        const dx = ox * 0.8 + (random() - 0.5) * 0.6;
        const dy = oy * 0.5 + 0.6 + (random() - 0.5) * 0.5;
        const l = Math.hypot(dx, dy) || 1;
        const len = (2.2 + random() * 2.9) * k;
        path.moveTo(x, y);
        path.lineTo(x + (dx / l) * len, y + (dy / l) * len);
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * dpr;
      ctx.lineCap = "round";
      ctx.stroke(path);
      ctx.globalAlpha = 1;
    };
    const count = Math.min(9000, ((w * h) / dpr / dpr) * (0.1 / Math.max(0.3, k / dpr)));
    strands(count, palette.deep, 0.85, 0.34);
    strands(count * 0.85, palette.sheen, 0.7, 0.34);

    const shade = ctx.createLinearGradient(0, top + h * 0.45, 0, top + h);
    shade.addColorStop(0, "transparent");
    shade.addColorStop(1, palette.deep);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = shade;
    ctx.fill(body);
    ctx.globalAlpha = 1;
    if (part.shade) {
      ctx.globalAlpha = Math.abs(part.shade);
      ctx.fillStyle = part.shade < 0 ? "#0b0b14" : "#ffffff";
      ctx.fill(body);
      ctx.globalAlpha = 1;
    }
  });
}
