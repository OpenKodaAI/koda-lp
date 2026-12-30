export type StateKind = "backlog" | "needs-you" | "planned" | "in-progress" | "in-review" | "done" | "cancelled";

/** The mark of a workflow state (from koda's StateGlyph): the shape fills as the work advances. */
export function StateGlyph({ kind, hue, size = 16 }: { kind: StateKind; hue?: number; size?: number }) {
  const ring = <circle cx="8" cy="8" r="6" strokeWidth="1.5" stroke="currentColor" />;
  const shapes: Record<StateKind, React.ReactNode> = {
    backlog: <circle cx="8" cy="8" r="6" strokeWidth="1.5" strokeDasharray="2.4 2.3" strokeLinecap="round" stroke="currentColor" />,
    planned: ring,
    "needs-you": (
      <>
        {ring}
        <path d="M6.4 6.5a1.65 1.65 0 1 1 2.3 1.6c-.5.2-.7.5-.7 1" strokeWidth="1.3" stroke="currentColor" strokeLinecap="round" />
        <circle cx="8" cy="11" r=".8" fill="currentColor" />
      </>
    ),
    "in-progress": (
      <>
        {ring}
        <path d="M8 4.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />
      </>
    ),
    "in-review": (
      <>
        {ring}
        <path d="M8 4.5a3.5 3.5 0 1 1 -3.5 3.5H8z" fill="currentColor" />
      </>
    ),
    done: (
      <>
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M5 8.2l2.1 2.1L11 6.2" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" stroke="var(--bg-canvas)" />
      </>
    ),
    cancelled: (
      <>
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M5.9 5.9l4.2 4.2m0-4.2l-4.2 4.2" strokeWidth="1.6" strokeLinecap="round" stroke="var(--bg-canvas)" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className="shrink-0"
      style={{ color: hue === undefined ? "var(--fg-muted)" : `oklch(0.66 0.15 ${hue})` }}
    >
      {shapes[kind]}
    </svg>
  );
}
