import type { MascotHue } from "../mascots/types";
import type { Part } from "./draw";

/** Objects of the sample team's office. Everything stands on the bottom edge of its box. */
export interface Thing {
  box: readonly [number, number];
  parts: Part[];
}

const rect = (x: number, y: number, w: number, h: number, r = 6) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
const dot = (x: number, y: number, r: number, ry = r) => `M${x - r} ${y} A${r} ${ry} 0 1 1 ${x + r} ${y} A${r} ${ry} 0 1 1 ${x - r} ${y} Z`;

const INK = "#1d1a22";
const CREAM = "#fbf3e2";
const BRASS = "#e2b04a";

/** A tower of fur, as tall as asked. */
export const tower = (hue: MascotHue, w: number, h: number): Thing => ({ box: [w, h], parts: [{ d: rect(0, 0, w, h, Math.min(w * 0.24, h / 2)), hue }] });

export const disc = (hue: MascotHue): Thing => ({ box: [60, 60], parts: [{ d: dot(30, 30, 29), hue }] });

export const door = (hue: MascotHue): Thing => ({
  box: [84, 170],
  parts: [
    { d: `M2 168 V26 Q2 2 26 2 H58 Q82 2 82 26 V168 Z`, hue },
    { d: rect(16, 22, 52, 56, 12), felt: "rgb(20 10 20 / 0.17)" },
    { d: rect(16, 92, 52, 60, 12), felt: "rgb(20 10 20 / 0.17)" },
    { d: dot(71, 90, 5.5), felt: BRASS },
    { d: dot(69.5, 88.5, 1.8), felt: "#fff2c9" },
  ],
});

const key = (hue: MascotHue): Thing => ({
  box: [92, 52],
  parts: [
    { d: rect(40, 19, 50, 14, 5), hue },
    { d: rect(66, 28, 9, 18, 3), hue },
    { d: rect(79, 28, 9, 14, 3), hue },
    { d: dot(26, 26, 24), hue },
    { d: dot(26, 26, 9.5), felt: "rgb(30 16 0 / 0.55)" },
  ],
});

export const things = {
  books: {
    box: [90, 74],
    parts: [
      { d: rect(6, 52, 80, 22, 6), hue: "moss" },
      { d: rect(12, 57, 6, 12, 2), felt: CREAM },
      { d: rect(12, 28, 70, 24, 6), hue: "coral" },
      { d: rect(70, 33, 6, 14, 2), felt: CREAM },
      { d: rect(4, 6, 74, 22, 6), hue: "sky" },
      { d: rect(11, 11, 6, 12, 2), felt: CREAM },
    ],
  },
  pencil: {
    box: [78, 124],
    parts: [
      { d: "M44 84 L56 26 L67 4 L72 28 L62 86 Z", hue: "coral" },
      { d: "M62 14 L67 4 L69.5 16 Z", felt: INK },
      { d: "M16 80 L16 34 L25 10 L34 34 L34 80 Z", hue: "honey" },
      { d: "M21 20 L25 10 L29 20 Z", felt: INK },
      { d: "M6 66 H72 L66 116 Q65 124 57 124 H21 Q13 124 12 116 Z", hue: "sky" },
    ],
  },
  screen: {
    box: [100, 96],
    parts: [
      { d: rect(36, 74, 28, 20, 4), hue: "fog" },
      { d: rect(2, 2, 96, 74, 16), hue: "fog" },
      { d: rect(13, 13, 74, 51, 9), felt: INK },
      { d: "M24 28 L36 38 L24 48 L20 44 L27 38 L20 32 Z", felt: "#7ee2a0" },
      { d: rect(40, 44, 22, 5, 2), felt: "#7ee2a0" },
    ],
  },
  plug: {
    box: [90, 100],
    parts: [
      { d: rect(26, 0, 9, 26, 3), felt: BRASS },
      { d: rect(55, 0, 9, 26, 3), felt: BRASS },
      { d: "M12 22 H78 V46 Q78 74 52 76 L52 98 H38 L38 76 Q12 74 12 46 Z", hue: "orchid" },
    ],
  },
  mailbox: {
    box: [100, 128],
    parts: [
      { d: rect(42, 66, 16, 62, 4), hue: "cocoa" },
      { d: "M4 74 V34 Q4 6 32 6 H68 Q96 6 96 34 V74 Z", hue: "coral" },
      { d: "M14 66 V36 Q14 18 31 18 Q48 18 48 36 V66 Z", felt: "rgb(20 10 20 / 0.3)" },
      { d: rect(18, 34, 34, 22, 3), felt: CREAM },
      { d: rect(78, 14, 6, 30, 2), felt: BRASS },
      { d: rect(78, 12, 18, 13, 3), felt: BRASS },
    ],
  },
  piggy: {
    box: [112, 92],
    parts: [
      { d: rect(26, 66, 16, 26, 6), hue: "orchid", shade: -0.16 },
      { d: rect(70, 66, 16, 26, 6), hue: "orchid", shade: -0.16 },
      { d: "M64 18 L78 2 L88 22 Z", hue: "orchid" },
      { d: dot(54, 48, 50, 33), hue: "orchid" },
      { d: dot(98, 50, 11, 12), hue: "orchid" },
      { d: dot(95, 50, 2.4, 3.4), felt: INK },
      { d: dot(102, 50, 2.4, 3.4), felt: INK },
      { d: dot(80, 38, 3.6, 5.4), felt: CREAM },
      { d: rect(38, 18, 26, 5, 2.5), felt: INK },
    ],
  },
  cabinet: {
    box: [110, 176],
    parts: [
      { d: rect(2, 2, 106, 174, 14), hue: "cocoa" },
      ...[14, 66, 118].flatMap((y): Part[] => [
        { d: rect(13, y, 84, 44, 9), felt: "rgb(20 10 10 / 0.24)" },
        { d: rect(40, y + 17, 30, 9, 4.5), felt: BRASS },
      ]),
    ],
  },
  safe: {
    box: [132, 128],
    parts: [
      { d: rect(18, 114, 18, 14, 4), hue: "fog", shade: -0.3 },
      { d: rect(96, 114, 18, 14, 4), hue: "fog", shade: -0.3 },
      { d: rect(2, 2, 128, 118, 20), hue: "fog" },
      { d: rect(16, 15, 100, 92, 13), felt: "rgb(12 12 24 / 0.24)" },
    ],
  },
  shelf: {
    box: [150, 104],
    parts: [
      { d: rect(12, 22, 17, 64, 5), hue: "coral" },
      { d: rect(30, 10, 15, 76, 5), hue: "honey" },
      { d: rect(46, 28, 19, 58, 5), hue: "sky" },
      { d: rect(66, 16, 15, 70, 5), hue: "moss" },
      { d: rect(82, 32, 18, 54, 5), hue: "iris" },
      { d: "M103 82 L116 26 Q117 22 121 23 L130 25 Q134 26 133 30 L120 86 Z", hue: "tangerine" },
      { d: rect(0, 84, 150, 14, 6), hue: "cocoa" },
    ],
  },
  computer: {
    box: [120, 118],
    parts: [
      { d: rect(44, 90, 32, 26, 4), hue: "mint", shade: -0.2 },
      { d: rect(2, 2, 116, 92, 20), hue: "mint" },
      { d: rect(16, 15, 88, 64, 12), felt: INK },
    ],
  },
  cloud: {
    box: [170, 100],
    parts: [{ d: "M36 98 C10 98 2 82 4 68 C6 52 20 44 34 46 C36 20 58 4 82 6 C104 8 118 22 122 38 C144 34 166 46 166 70 C166 88 152 98 134 98 Z", hue: "sky", shade: 0.12 }],
  },
  cart: {
    box: [120, 66],
    parts: [
      { d: "M4 4 H116 L104 48 Q102 54 95 54 H25 Q18 54 16 48 Z", hue: "coral" },
      { d: dot(34, 54, 11), felt: INK },
      { d: dot(86, 54, 11), felt: INK },
      { d: dot(34, 54, 4), felt: BRASS },
      { d: dot(86, 54, 4), felt: BRASS },
    ],
  },
  bubble: {
    box: [84, 74],
    parts: [
      { d: "M20 4 H64 Q80 4 80 20 V40 Q80 56 64 56 H40 L22 72 L24 56 H20 Q4 56 4 40 V20 Q4 4 20 4 Z", hue: "sky" },
      { d: dot(26, 30, 4.4), felt: CREAM },
      { d: dot(42, 30, 4.4), felt: CREAM },
      { d: dot(58, 30, 4.4), felt: CREAM },
    ],
  },
  notebook: {
    box: [70, 84],
    parts: [
      { d: rect(4, 2, 62, 80, 9), hue: "iris" },
      { d: rect(22, 18, 34, 20, 4), felt: CREAM },
      { d: rect(10, 8, 4, 68, 2), felt: "rgb(20 10 40 / 0.3)" },
    ],
  },
  key: key("honey"),
  keyRed: key("coral"),
  keyBlue: key("sky"),
  paper: {
    box: [66, 84],
    parts: [
      { d: "M4 10 Q4 2 12 2 H42 L62 22 V74 Q62 82 54 82 H12 Q4 82 4 74 Z", hue: "tangerine" },
      { d: rect(15, 34, 36, 5, 2.5), felt: CREAM },
      { d: rect(15, 47, 36, 5, 2.5), felt: CREAM },
      { d: rect(15, 60, 22, 5, 2.5), felt: CREAM },
    ],
  },
  plane: {
    box: [96, 76],
    parts: [
      { d: "M4 36 L92 4 L56 72 L42 46 Z", hue: "mint" },
      { d: "M42 46 L92 4 L50 60 Z", felt: "rgb(10 40 40 / 0.3)" },
    ],
  },
  lamp: {
    box: [120, 76],
    parts: [
      { d: rect(57, 0, 6, 26, 2), felt: INK },
      { d: dot(60, 68, 13, 9), felt: "#fff0b8" },
      { d: "M44 22 H76 L116 60 Q118 68 108 68 H12 Q2 68 4 60 Z", hue: "tangerine" },
    ],
  },
  bell: {
    box: [80, 84],
    parts: [
      { d: dot(40, 74, 9), hue: "cocoa" },
      { d: dot(40, 8, 7), hue: "honey" },
      { d: "M40 8 C20 8 17 28 16 44 C15 58 6 60 6 70 H74 C74 60 65 58 64 44 C63 28 60 8 40 8 Z", hue: "honey" },
    ],
  },
  /** A telegraph pole. The line lies on the brass knob at its top. */
  pole: {
    box: [64, 190],
    parts: [
      { d: rect(4, 24, 56, 12, 5), hue: "cocoa", shade: -0.18 },
      { d: rect(25, 14, 14, 176, 5), hue: "cocoa", shade: -0.18 },
      { d: dot(32, 9, 7.5), felt: BRASS },
      { d: dot(30, 7, 2.4), felt: "#fff2c9" },
    ],
  },
  /** A mound with a way through it. */
  mound: {
    box: [330, 128],
    parts: [
      { d: "M4 126 C30 44 96 8 165 8 C234 8 300 44 326 126 Z", hue: "moss", shade: -0.34 },
      { d: dot(62, 96, 29, 27), hue: "fog", shade: -0.3 },
      { d: dot(62, 97, 18, 17), felt: INK },
      { d: dot(268, 96, 29, 27), hue: "fog", shade: -0.3 },
      { d: dot(268, 97, 18, 17), felt: INK },
    ],
  },
  /** A computer that never goes home. */
  rack: {
    box: [96, 150],
    parts: [
      { d: rect(2, 2, 92, 146, 16), hue: "fog", shade: -0.2 },
      ...[16, 58, 100].map((y): Part => ({ d: rect(13, y, 70, 32, 9), felt: INK })),
    ],
  },
  stump: {
    box: [84, 62],
    parts: [
      { d: rect(6, 8, 72, 54, 12), hue: "cocoa", shade: -0.18 },
      { d: dot(42, 11, 36, 9), hue: "honey", shade: -0.12 },
    ],
  },
  /** The evening train, lights on. */
  train: {
    box: [560, 90],
    parts: [
      { d: rect(160, 58, 24, 7, 2), felt: INK },
      { d: rect(332, 58, 24, 7, 2), felt: INK },
      ...[30, 62, 116, 148, 202, 234, 288, 320, 380, 412, 480, 512].map((x): Part => ({ d: dot(x, 78, 10), felt: INK })),
      { d: rect(6, 14, 162, 60, 16), hue: "sky", shade: -0.1 },
      { d: rect(178, 14, 162, 60, 16), hue: "sky", shade: -0.1 },
      { d: "M350 30 Q350 14 366 14 H470 C520 16 546 44 553 62 Q556 74 542 74 H366 Q350 74 350 58 Z", hue: "coral", shade: -0.06 },
      ...[20, 68, 116, 192, 240, 288, 366, 414].map((x): Part => ({ d: rect(x, 27, 36, 23, 8), felt: "#ffe7a3" })),
      { d: "M466 27 H474 C500 29 516 38 526 50 H474 Q466 50 466 42 Z", felt: "#ffe7a3" },
    ],
  },
  padlock: {
    box: [70, 84],
    parts: [
      { d: "M14 44 V26 Q14 4 35 4 Q56 4 56 26 V44 H45 V27 Q45 15 35 15 Q25 15 25 27 V44 Z", felt: "#8d8da0" },
      { d: rect(4, 36, 62, 46, 12), hue: "fog" },
      { d: dot(35, 55, 5.5), felt: INK },
      { d: rect(32.5, 57, 5, 13, 2), felt: INK },
    ],
  },
} satisfies Record<string, Thing>;

export type ThingName = keyof typeof things;
