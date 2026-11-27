# Changelog

## 2.1.0 (2026-11-27)

Docs and hygiene. No API changes: every component, shot, `view()` and audit option is as in 2.0.0.

- **Loopholes closed.** Every place that allows `lead={0}` (SKILL.md and eight primitive files) now says: if you
  pass it, name the one thing the viewer must see begin; everything else in the shot keeps the default lead.
  `motionReport()` is described as a floor (a 1 px drift passes it, so does a `stepped` layer over an unchanging
  screen); the test is whether a still of frame 0 looks like a frame from the middle of a move. The dead-time
  check now stops trimming before it cuts into a payoff.
- **Banned list.** The house "never" rules are one `### Banned` list in SKILL.md; duplicates removed from the
  SKILL.md prose and `references/style.md` (which keeps the positive numbers).
- **Description** rewritten to open with its triggers, with a negative trigger (not for recording a real terminal,
  which is remotion-terminal-replay, data visualisation, talking-head or non-software video); `plugin.json`
  matches it.
- **SKILL.md slimmed** from about 4,000 to about 2,750 words. "Review your own cut" moved to the new
  `references/review.md`; "Aspect ratios and 9:16" and the 45 s beat sheet moved to `references/recipes.md`, each
  with a pointer saying when to read it. Pitfalls a Remotion model already knows (frame purity, `Math.random`,
  bundled fonts, increasing input ranges) cut.
- **Frontmatter**: `license: MIT` and a `compatibility` line (Remotion 4, node 18+ / 22.18+ for tests, python3,
  ffmpeg and unzip); a `Last reviewed` comment.
- Contents lists in `references/recipes.md`, `references/style.md` and `references/primitives/window-chrome.md`.
- `scripts/fetch-ambient.mjs --help` prints its header.
- Time-relative wording ("weighted to 2026", "(newest)") replaced with fixed dates.

## 2.0.0

Shots you can trust: every shot is a component that cuts in already in motion, and an audit proves it.

### Breaking

- **Snippets became shots.** Each primitive's code moved out of `references/primitives/<slug>.md` into
  `assets/shots/<slug>.tsx` (the component, same export names as the old snippets) and `assets/shots/<slug>.view.ts`
  (its motion, pure). The md files now hold a short usage example and a *Customize* section. Copy the whole kit
  (`cp -R "$SKILL_DIR"/assets src/kit`) and import `./kit/shots/<slug>` instead of pasting a snippet.
  `guides/render.mjs` no longer extracts snippets into `src/snippets/`; the guides import `assets/shots/` directly.
  `ambient-bed` and `window-chrome` stay as md patterns over existing assets.
- **The shot clock.** Every moving thing runs on `shotTime(frame, fps, lead = 1) = frame / fps + lead`
  (`assets/path.ts`; `useShotTime(lead?, clock?)` in `assets/useShotTime.ts`). Frame 0 is 1 s into the action, so
  times you pass (keys, `start`, `at`, staggers) are on that clock, not on the Sequence's frames:
  - `TiltedPlane`: `from` is the pose at clock 0 (`lead` before the cut), `to` the pose on the last frame;
    new `lead` prop. `poseAt`, `project` and `bandAlong` moved to `path.ts` (still re-exported).
  - `StreamIn`, `TypeOn`, `SelfDrawingPath`, `Cursor`: new `lead` (default 1) and `clock` props. To get 1.x
    timing, pass `lead={0}`, which is right only for the one thing the viewer must see begin.
  - `Cursor`: `pressAt(keys, t)` takes the shot-clock time in seconds (was `frame, fps`); new `cursorAt(keys, t)`.
  - `TypeOn`: `keyFrames(text, start, cps, fps, seed, lead = 1)` moved to the pure `assets/keys.ts` (re-exported);
    frames before 0 were typed before the cut. Jitter now comes from a pure seeded `rand()`, so schedules differ
    slightly from 1.x.
- **Eases from rest removed** from the shots: `phone-macro`, `node-graph`, `depth-dolly`, `dial-carousel`,
  `push-pull`, `cursor-click` and others now carry, run linear or `approach()` plus a drift.
- **`tokens.ts` is pure**: `EASE` is built on `bezier()` from `path.ts` instead of Remotion's `Easing` (same
  curves). Copy `path.ts` with it.
- **Key sounds**: the companion skill is now `keyboard-sounds`, and its `KeyClicks` takes
  `strokes: { frame, code }[]` (no `at`/`text`). `keyStrokes(text, start, cps, fps, seed, lead)` in `keys.ts`
  returns exactly that, on the frames `TypeOn` draws.

### Added

- `assets/audit.ts`: `motionReport(view, { frames, fps, lead, beats })` samples a view and reports first- and
  last-frame speed, velocity sign changes, distinct moves, rigid groups, static objects while the camera moves,
  content paused at the cut and camera kinks on beats; `formatReport()` prints it. "Review your own cut" checks
  1-3, 6 and 7 point at it.
- Each shot's pure `view(t, props) → { pose?, focus?, layers }` and `defaults`.
- `path.ts`: `shotTime`, `ramp`, `bezier`, `springAt` (the closed form of Remotion's spring), `rand`.
- `scripts/test/` (`node --test scripts/test/*.test.mjs`): the audit on every shot's `view()` with default props
  (`end-card` and `title-card` exempt: their start is the beat), the audit itself, and the key schedule.
- SKILL.md: a "Cut into motion" rule near the top; "Study a film yourself" moved to `references/study.md`.
- `audit.ts`: a third layer kind, `stepped`, for content that changes in discrete steps (a recorded terminal
  screen: a 30 Hz take at 60 fps, which the `moves` check counted as dozens of moves). It skips the move, velocity
  and rest checks; a new `hold` check fails it when one step stays on screen longer than `maxHold` ms (default 120,
  set per layer or in the options), and it counts as content for `content-paused`. Its track reports `steps`,
  `hold` and `holdAt`; stepped layers are left out of the rigid check. The header now says `audit.ts` imports
  `./path` (keep it next to `path.ts`, as `cp -R assets src/kit` does); a test checks that is its only import.
  Documented in SKILL.md "Review your own cut".
- `DialCarousel`: a `tick` prop (tick and rim width, px; default 1.5, the old fixed value).

### Changed

- **Typing speeds follow the `keyboard-sounds` presets.** `style.md`, `recipes.md`, `prompt-type-send.md` and
  `terminal-title.md` gave 12-20 chars/s for typing. A person types at ≈6.5-7 effective chars/s (`fluent`, the
  default), ≈4.5-5 composing a prompt (`considered`) or ≈8 when fast (`fast`), and above about 10 is not human.
  12-20 chars/s is kept only for stylised title and URL type-ons. To make typing quicker, cut the middle of the
  line or speed the whole take up under a speed badge. `prompt-type-send`'s defaults now match: `cps` 7 (was
  15), `text` 'Draft the release notes' (shorter, so it posts before `sendAt`) and `start` 0.45 (a key lands on
  frame 1).
- **Guide strips re-rendered** (all 40 in `references/primitives/img/`), from the 2.0 shots. The first panel is
  now frame 0 for `dial-carousel` (`at` 0, 1.6, 3.1), `depth-dolly` (0, 1.4, 4.6) and `partner-lockup`
  (0, 0.2, 1.7). `rolling-word` moved to 0.15, 0.8, 1.9 so each panel shows a different word. The dial guide
  draws 12 px ticks, so they survive the 1/6 scale.
- `guides/render.mjs` chdirs into `--project` before it bundles and renders. Remotion caches its browser under the
  cwd (in `<cwd>/.remotion` when no package.json is above it), so running the script from the skill used to
  download Chrome into the skill.
