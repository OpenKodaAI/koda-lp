"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { tower } from "./objects";
import { Plush } from "./plush";

/** A plank of fur as long as the space it is in: the edge of a desk, a rail of hooks. */
export function Rail({ className, height = 20 }: { className?: string; height?: number }) {
  const node = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(height < 16 ? 76 : 560);
  useEffect(() => {
    if (!node.current) return;
    const size = new ResizeObserver(([entry]) => entry && setWidth(Math.max(40, Math.round(entry.contentRect.width))));
    size.observe(node.current);
    return () => size.disconnect();
  }, []);
  const { parts, box } = useMemo(() => tower("cocoa", width, height), [width, height]);
  return (
    <span ref={node} className={cn("rail-plank", className)} style={{ height }}>
      <Plush parts={parts} box={box} width={width} seed="rail" />
    </span>
  );
}
