"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/docs/load";

export function OnThisPage({ headings }: { headings: Heading[] }) {
  const [current, setCurrent] = useState(headings[0]?.id);

  useEffect(() => {
    const nodes = headings.flatMap((h) => document.getElementById(h.id) ?? []);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      const passed = nodes.filter((node) => node.getBoundingClientRect().top < line);
      setCurrent((passed.at(-1) ?? nodes[0])?.id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [headings]);

  if (headings.length < 2) return <div />;
  return (
    <nav className="toc" aria-labelledby="toc-title">
      <h2 id="toc-title">On this page</h2>
      <ul>
        {headings.map((h) => (
          <li key={h.id} data-depth={h.depth}>
            <a href={`#${h.id}`} aria-current={current === h.id ? "location" : undefined}>
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
