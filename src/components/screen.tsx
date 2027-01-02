import { cn } from "@/lib/cn";

/** A screenshot of the app from public/screens, in the theme of the page or a fixed one. */
export function Screen({
  name,
  alt,
  theme,
  className,
  eager = false,
  shape = "window",
}: {
  name: string;
  alt: string;
  theme?: "light" | "dark";
  className?: string;
  eager?: boolean;
  shape?: "window" | "phone";
}) {
  const [width, height] = shape === "phone" ? [786, 1704] : [2160, 1350];
  const themes = theme ? [theme] : (["light", "dark"] as const);
  return (
    <>
      {themes.map((t) => (
        // Already WebP at the size it is shown; the theme's twin stays unloaded while hidden.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={t}
          src={`/screens/${name}-${t}.webp`}
          alt={alt}
          width={width}
          height={height}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          data-screen={theme ? undefined : t}
          className={cn("screen", className)}
        />
      ))}
    </>
  );
}
