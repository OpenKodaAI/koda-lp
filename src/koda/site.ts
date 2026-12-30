import source from "./source.json";

export const SITE_URL = "https://koda.ryaneloy.dev";
export const REPO_URL = "https://github.com/ryan-mf-eloy/koda";
export const LIVE_URL = "/live/index.html";

/** The Koda commit this site describes and embeds (written by scripts/sync-koda.mjs). */
export const kodaSource = {
  ...source,
  short: source.commit.slice(0, 8),
  url: `${REPO_URL}/tree/${source.commit}`,
};

/** A screen of the embedded app, e.g. `liveHref("/tasks", "dark")`. */
export function liveHref(route: string, theme?: "light" | "dark", lang: "en" | "pt-BR" = "en"): string {
  const params = new URLSearchParams({ lang });
  if (theme) params.set("theme", theme);
  return `${LIVE_URL}?${params}#${route}`;
}

export const repoFile = (path: string) => `${REPO_URL}/blob/main/${path}`;
