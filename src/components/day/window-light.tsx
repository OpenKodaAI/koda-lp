import type { CSSProperties } from "react";
import "./window-light.css";

/** Sunlight (later, moonlight) falling through a tall sash window onto the wall behind the page. */
export function WindowLight({ moon = false }: { moon?: boolean }) {
  return (
    <div className="light" data-moon={moon} aria-hidden>
      <div className="light-window">
        {[0, 1, 2, 3, 4, 5].map((pane) => (
          <i key={pane} style={{ "--x": pane % 2, "--y": Math.floor(pane / 2) } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
