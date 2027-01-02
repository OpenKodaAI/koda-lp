# koda-lp

The website and documentation of [Koda](https://github.com/OpenKodaAI/koda), an open source desktop
app where AI agents are teammates. It lives at [koda.ryaneloy.dev](https://koda.ryaneloy.dev), and Vercel publishes
what is on `main`.

```bash
pnpm install
```

```bash
pnpm dev
```

## What is here

| Path                      | Holds                                                                        |
| ------------------------- | ---------------------------------------------------------------------------- |
| `content/docs/`           | The documentation, one MDX file per page                                     |
| `src/lib/docs/nav.ts`     | The order of the docs and which agent hosts each section                     |
| `src/components/day/`     | The landing page: one working day, section by section                         |
| `src/components/docs/`    | The docs shell and the components available in MDX                           |
| `src/koda/mascots/`       | Koda's mascot engine, copied from the app                                    |
| `public/live/`            | Koda's browser build, embedded as the live app. Generated, do not edit       |
| `public/screens/`         | Screenshots taken from that build, in both themes, some as a phone. Generated |
| `scripts/`                | Everything that is copied, generated or checked against a Koda checkout      |
| `DESIGN.md`               | The idea behind the site and the rules that keep it coherent                 |

## When Koda changes

Point the scripts at a Koda checkout with its dependencies installed:

```bash
node scripts/sync-koda.mjs ../koda
```

This rebuilds the live app and records the commit the docs name in their status bar. Then retake the
screenshots (needs Playwright):

```bash
node scripts/capture-screens.mjs
```

Finally, update the pages in `content/docs` that the change touches. Each page names its source document
in the Koda repository. This compares every page with that checkout: links and anchors between pages, paths of
source files, `pnpm` scripts, screenshots and the routes of the live app.

```bash
pnpm check:docs ../koda
```

## When models change

The *Make a teammate* section offers real models, each with the effort levels its provider accepts:

```bash
node scripts/sync-models.mjs
```

The list of models and their default level is at the top of that script; the levels come from
[models.dev](https://models.dev), the catalogue Koda uses. `--check` says whether the file is still true.
The table in `content/docs/team/agents.mdx` repeats them.

## Write a page

1. Create `content/docs/<section>/<page>.mdx` with `title` and `summary`. The summary is what the
   section's host says at the top, so write it to be spoken: two sentences, no jargon.
2. Add it to `src/lib/docs/nav.ts`. The sidebar, search, sitemap and previous/next links follow.
3. Available in MDX: `<Shot name alt>`, `<Phones shots={[["phone-home", "alt"]]}>`, `<Keys of="mod K" />`,
   `<Note title>`, `<State kind hue>`, `<MoodBoard />`, `<ProcessMap />`.

```bash
pnpm lint && pnpm build
```

## Licence of what is copied

The mascot engine, the design tokens, the screenshots and the live app come from Koda, which is MIT
licensed.
