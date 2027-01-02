# Design

## The idea

Koda calls itself *one calm window*. So the site is that window, and scrolling is one working day in it.

- **The frame is the app's.** One sheet of light, violet in one corner and pink in the other, with a page that floats
  on it. The tabs above are a capsule; the dock below has one icon per section and a thumb that glides between them.
- **The dock is a ledge.** The seven agents of Koda's sample workspace stand on it. They fill the
  hero, hop down to the ledge as you scroll, and act out the rest of the day.
- **The day is real structure.** Every section has a time. The clock and the running cost in the dock follow the
  scroll, sunlight from a window crosses the wall, the sun sets while you are on your way home, and at 18:40 the
  lights go off. The page shows both of the app's themes without a theme switch.
- **You can join.** Make an agent in *Hire* and it lands on the ledge, stays for the night, and walks
  along the bottom of the docs as you read. It is stored in `localStorage` (`koda:teammate`).
- **The docs have hosts.** Each section belongs to the agent whose job it is, and every page opens with
  that agent saying the summary.

## Sections

| Time  | Section     | What it proves                                    | You can                                              |
| ----- | ----------- | ------------------------------------------------- | ---------------------------------------------------- |
| 9:00  | Hero        | Agents have a name, a face and a job              | Overhear them, press one and go to their work        |
| 9:05  | Home        | State is readable at a glance                     | Visit each desk: approve, retry, ask, pick, wake     |
| 9:40  | Chat        | Talk where the work is; decisions wait            | Ask with one press, get plans, images and pipelines  |
| 11:15 | Hire        | You say what the agent does, Koda sets up the rest | Give it a job, change what you like, keep it        |
| 12:30 | Lunch       | You decide how far they go alone                  | Pick a mode, then answer Rune door by door           |
| 14:00 | Tasks       | The workflow is yours and Git drives it           | Watch Git move the card, drag it, rewrite a rule     |
| 16:20 | Code        | You review before it ships                        | Send a note, stage, commit, push, open a pull request |
| 17:40 | Away        | Your phone reaches the team, and only your phone  | Lay the line four ways, answer Rune, turn the computer off |
| 18:40 | Overnight   | Automations                                       | Drag the moon                                        |
| 21:00 | Cost        | Every number has an owner                         | Split it three ways, set a budget for the month      |
| 22:30 | Try it      | The interface is real                             | Use the app itself                                   |
| 23:05 | Private     | Everything stays on your computer                 | Have Sage put things away, stop everyone             |
| 23:40 | Run it      | It is yours                                       | Copy three commands, start the day again             |

Times, moods, running counts and cost live in `src/components/day/schedule.ts`. The status bar draws one
equal stretch per section and the sun travels along its rim; dragging the sun scrolls the page.

Quick search (`src/components/search`) opens with Ctrl or Cmd K on every page and knows the sections, the
screens of the live app and the docs.

## Rules

1. **Koda's design system is the only one.** Tokens come from the app (`src/app/globals.css`). One surface, white or
   black: no boxes in boxes, no lines between rows, space does that. Controls are capsules, and the main action is
   the inverse of the page. Large text is regular and tight, never bold. What is chosen sits in a neutral capsule.
   No brand colour. Colour means state, or it is an agent.
2. **It is the sample team's day.** Names, messages, automations and costs come from the app's own fixtures
   or continue their story. Facts about other people's products, such as effort levels, come from a source
   and a script, never from memory. The site presents Koda as a whole; it carries no roadmap.
3. **The product shows itself.** First choice, a working piece of it on the app's own sample data. Then the
   live app, then a screenshot from `public/screens`. The characters are *agents* or go by name.
4. **Motion belongs to the agents.** Everything else stays under 250 ms, except the lights and what hangs on a
   spring. The springs are the app's (`--ease-open`, `--ease-control`, `--ease-page`, `--ease-press`). With reduced
   motion the agents hold still and the content is all there.
5. **Quiet copy.** Sentence case, plain verbs, a little humour. Say what it does and what it does not.
6. **One h1, real headings, real buttons.** AA contrast in both themes, everything reachable by keyboard.

## One material, and no stock parts

Everything on the landing page that is not the app itself is made of what the team is made of.

- **Fur and felt** (`src/koda/plush`). `draw.ts` grows the mascots' fur, with their dyes and their light, on any
  closed outline. `objects.ts` holds the office: doors, keys, a cabinet, a piggy bank, a mine cart. A new object is
  a few outlines in there, then `<Thing name>`. A canvas draws it once, when the browser is free; the HTML carries
  a smooth version.
- **Scenes instead of widgets.** Permissions are keys on hooks and doors in a corridor. The workflow is a Git graph
  drawn as a railway, with Rune in the cart. The bill is towers as tall as their owners cost. A schedule is a night
  sky whose moon you pull. Privacy is a lit house and the dark outside. Tests are a string of lights. Remote access is
  a line of yarn from the desk to your phone, over poles, through a mound or by way of somebody in sunglasses.
- **Words instead of switches** (`words.tsx`). A choice is a word in a sentence, and a capsule glides to the one you
  press. No cards inside cards, no gradient tiles, no charts from a library.
- **Agents ask, you answer in their bubble.** The button sits right under the question. A bubble always has a
  tail, and it points at whoever is talking. If everyone sleeps, the moon talks.
- **Few words.** A section gets a title. If it needs a paragraph, the scene is not finished.
- The channel, the diff, the phone and the embedded app stay as Koda draws them: they are the product. A piece of the
  app on the page sits in a `.mini`, a small window with the same light and the same floating page.

## The way home

*Away* (`away-section.tsx` and `away/`) is the one section without a wall: its sky is the dusk between the white half
of the page and the black one.

- `away/line.ts` is the yarn: four spans on springs between marks (`data-at`) that CSS places, so each way and each
  width of the window only moves the marks. It draws the DOM directly, sleeps when nothing moves, and delivers at once
  with reduced motion.
- Encryption is shown, not explained. A letter can be read at both ends and nowhere on the way.
- Every way is laid as Koda does it: the line drops, both screens show the same six digits, then it goes in.
- What you press on the phone happens at the desk. If you turn the computer off, the phone loses Koda and Rune falls
  asleep, but Bolt goes on, because that one works on a computer that stays on.
- `DayTracker` writes `--set` (0 to 1) on everything with the class `sunset`.

## Sections that show themselves

Every interactive section is wrapped in `<Show>` (`src/components/day/show.tsx`). When it reaches the middle
of the window an agent takes a pointer with its name on it and uses the section, like someone sharing a
screen. The rules:

- It plays once. The agent stands on something in the scene (a desk, the rail, the top of the sky) or brings a
  little shelf (`perch`), offers to show you, says what it is doing, and stops or plays it again.
- A moving mouse holds it. A press or a key takes over for good, and `onTake` undoes what was only for show.
- A script does what an agent may do. It never approves, hires or sends in the visitor's place: it goes to
  the button and says it is yours. What it does is not written to the day's memory (`did()`).
- It must not change the height of the page, and it does not run with reduced motion.

## How it works

- `DayTracker` is the only scroll listener on the landing page. It writes text and CSS variables
  (`--day`, `--set`, `--walk`, `--hop`) and never re-renders React, except when the section changes.
- The page's HTML carries smooth mascots. Their fur is about 60 KB each and grows in the browser.
- The team stands large in the hero, then lives inside the dock (`data-team-slot`), so it never covers text.
- The window frame (`.window-frame`) lies over the page and is masked: what you see of the page is the hole in it. That
  keeps the rounded corners without clipping or repainting what scrolls.
- `src/components/day/store.ts` remembers what the visitor does. Moods, counts, lists and the digest read from it;
  a section that asks for a decision should write there with `did()`.
- When a button disappears after being pressed, move focus with `focusLater()`.
- `--stage` in `ledge.css` is the height the team needs in the hero, and `.hero` keeps that much floor free. If words
  and team do not fit in one window the hero grows; never let one cover the other.
- Scroll variables go on the one element that reads them (`put()` in `day-tracker.tsx`), never on the root: there
  each frame restyles the whole page and scrolling drops to 20 frames a second.
- Sections sit inside `<Fresh>`, so "Start the day again" resets everything but the visitor's teammate.
- `src/koda/sample-changes.json` and `src/koda/brands.ts` are generated from Koda's fixtures and artwork.
- The live app is about 1 MB. On a computer it loads when its section is on screen; on a phone, or when the
  browser asks to save data, only when someone presses *Start Koda*. In a narrow window it is the phone's Koda.
- `src/koda/models.json` is written by `scripts/sync-models.mjs` from models.dev.
- Docs are MDX compiled at build time. Nothing about them runs in the browser except search, the table of
  contents and the reader.
