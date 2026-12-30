"use client";

import { type CSSProperties } from "react";
import { things, type ThingName } from "./objects";
import { Plush } from "./plush";

/** One of the office's objects, by name. */
export function Thing({ name, width, className, style }: { name: ThingName; width: number; className?: string; style?: CSSProperties }) {
  const { box, parts } = things[name];
  return <Plush parts={parts} box={box} width={width} seed={name} className={className} style={style} />;
}
