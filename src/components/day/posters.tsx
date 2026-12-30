"use client";

import { type ReactNode } from "react";
import { Mascot } from "@/koda/mascots/Mascot";
import { team } from "@/koda/team";
import "./posters.css";

/** Pixel's four directions for the launch page of the sample team's checkout. */
export const posters: { id: string; name: string; art: ReactNode }[] = [
  {
    id: "tap",
    name: "One tap: a big soft button and very few words",
    art: (
      <>
        <b>One tap.</b>
        <Mascot spec={{ seed: "tap", shape: "circle", hue: "coral", accessory: "none" }} size={208} mood="idle" animated={false} extras={false} />
      </>
    ),
  },
  {
    id: "crowd",
    name: "The whole team, wall to wall",
    art: (
      <>
        <span className="poster-crowd">
          {Array.from({ length: 18 }, (_, i) => (
            <Mascot key={i} spec={{ ...team[(i * 3 + Math.floor(i / 6)) % 7]!.spec, seed: `c${i}` }} size={72} animated={false} extras={false} />
          ))}
        </span>
        <b>Everyone checks out.</b>
      </>
    ),
  },
  {
    id: "type",
    name: "Only type: pay, done",
    art: (
      <b>
        Pay.
        <br />
        Done.
      </b>
    ),
  },
  {
    id: "peek",
    name: "Someone peeks in to say it is ready",
    art: (
      <>
        <b>Is it ready? It is ready.</b>
        <Mascot spec={{ seed: "peek", shape: "square", hue: "moss", accessory: "beanie" }} size={208} animated={false} extras={false} />
      </>
    ),
  },
];

export function Poster({ id }: { id: string }) {
  const poster = posters.find((p) => p.id === id)!;
  return (
    <span className="poster" data-poster={id} role="img" aria-label={poster.name}>
      <span aria-hidden>{poster.art}</span>
    </span>
  );
}
