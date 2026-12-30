# Design

## The idea

Koda calls itself *one calm window*. So the site is that window, and scrolling is one working day in it.

- **The frame is the app's.** A title bar whose tabs are the pages, a rounded canvas, a status bar.
- **The status bar is a ledge.** The seven agents of Koda's sample workspace stand on it. They fill the
  hero, hop down to the ledge as you scroll, and act out the rest of the day.
- **The day is real structure.** Every section has a time. The clock and the running cost in the status
  bar follow the scroll, sunlight from a window crosses the wall, and at 18:40 the lights go off. The page
  shows both of the app's themes without a theme switch.
- **You can join.** Make an agent in *Hire* and it lands on the ledge, stays for the night, and walks
  along the bottom of the docs as you read. It is stored in `localStorage` (`koda:teammate`).
- **The docs have hosts.** Each section belongs to the agent whose job it is, and every page opens with
  that agent saying the summary.

## Sections

| Time  | Section     | What it proves                                    | You can                                              |
| ----- | ----------- | ------------------------------------------------- | ---------------------------------------------------- |
| 9:00  | Hero        | Agents have a name, a face and a job              | Watch them wake up, say hello                        |
| 9:05  | Home        | State is readable at a glance                     | Approve, retry, watch the list sort                  |
| 9:40  | Chat        | Talk where the work is; decisions wait            | Type @, open the steps, answer the decision          |
| 11:15 | Hire        | An agent is a look, a brain and abilities         | Build one and keep it                                |
| 12:30 | Lunch       | You decide how far they go alone                  | Change the mode and see which door stops Rune        |
| 14:00 | Tasks       | The workflow is yours and Git drives it           | Fire events, drag the card, rewrite a rule           |
| 16:20 | Code        | You review before it ships                        | Send a note, stage, commit, push, open a pull request |
| 18:40 | Overnight   | Automations                                       | Drag the moon                                        |
| 21:00 | Cost        | Every number has an owner                         | Split it by agent, model or provider                 |
| 22:30 | Try it      | The interface is real                             | Use the app itself                                   |
| 23:05 | What works  | What is built and what is not                     | Walk Rune along the milestones                       |
| 23:40 | Run it      | It is yours                                       | Copy three commands, start the day again             |

Times, moods, running counts and cost live in `src/components/day/schedule.ts`. The status bar draws one
equal stretch per section and the sun travels along it; dragging the sun scrolls the page.

Quick search (`src/components/search`) opens with Ctrl or Cmd K on every page and knows the sections, the
screens of the live app and the docs.

## Rules

1. **Koda's design system is the only one.** Tokens come from the app (`src/app/globals.css`). Neutral
   surfaces, no brand colour. Colour means state, or it is an agent.
2. **Nothing invented.** Names, messages, automations and costs come from the app's own fixtures. If the
   app cannot do it yet, the page says so.
3. **The product shows itself.** First choice, a working piece of it on the app's own sample data. Then the
   live app, then a screenshot from `public/screens`. Never a drawing of an interface that does not exist.
4. **Motion belongs to the agents.** Everything else stays under 250 ms, except the lights. With reduced
   motion the agents hold still and the content is all there.
5. **Quiet copy.** Sentence case, plain verbs, a little humour. Say what it does and what it does not.
6. **One h1, real headings, real buttons.** AA contrast in both themes, everything reachable by keyboard.

## How it works

- `DayTracker` is the only scroll listener on the landing page. It writes text and CSS variables
  (`--day`, `--walk`, `--hop`) and never re-renders React, except when the section changes.
- The page's HTML carries smooth mascots. Their fur is about 60 KB each and grows in the browser.
- The team stands large in the hero, then lives inside the status bar (`data-team-slot`), so it never covers text.
- `src/components/day/store.ts` remembers what the visitor does. Moods, counts, lists and the digest read from it;
  a section that asks for a decision should write there with `did()`.
- When a button disappears after being pressed, move focus with `focusLater()`.
- `--stage` in `ledge.css` is the height the team needs in the hero, and `.hero` keeps that much floor free. If words
  and team do not fit in one window the hero grows; never let one cover the other.
- Scroll variables go on the one element that reads them (`put()` in `day-tracker.tsx`), never on the root: there
  each frame restyles the whole page and scrolling drops to 20 frames a second.
- Sections sit inside `<Fresh>`, so "Start the day again" resets everything but the visitor's teammate.
- `src/koda/sample-changes.json` and `src/koda/brands.ts` are generated from Koda's fixtures and artwork.
- The live app is about 1 MB and loads only when someone presses *Start Koda*.
- Docs are MDX compiled at build time. Nothing about them runs in the browser except search, the table of
  contents and the reader.
