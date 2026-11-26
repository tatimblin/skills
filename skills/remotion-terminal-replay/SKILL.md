---
name: remotion-terminal-replay
description: Records real terminal sessions (any CLI, a shell, Claude Code) in a private tmux server, typed by a script with a seeded human typing rhythm, into one capture of frames, keystrokes and markers; scrubs identity and secrets out of it and audits the result; then replays it frame-exact in Remotion with an edit decision list that cuts or speeds up waiting time honestly, a terminal screen component, a speed badge and the logged keystrokes for key sounds. Use when a product or launch video should show a real terminal or Claude Code session instead of a mock-up, when recording a CLI demo for Remotion, when asked to "record a take", "replay a tmux session", "capture a terminal for a video", "cut model time" or "type like a human" in a video, or when scrubbing a terminal recording of home paths, usernames, hostnames and emails before publishing.
---

# Remotion terminal replay

A mock-up of a terminal always looks a little wrong. This skill films the real thing: a story script starts
programs in a private tmux server, types into them a key at a time with a human rhythm, waits for what appears and
marks the beats. Everything lands in one `capture.jsonl` (every screen change, every key, every marker, one
clock). A scrub takes identity and secrets out and an audit proves it. In Remotion, an edit decision list picks
the stretches to play and how fast, and `TerminalScreen` draws each captured frame exactly as recorded, while the
logged keys drive real key sounds on the frames they landed.

Generic: works for any terminal program. The Claude Code layer (ready/trust handling, slash commands, the preset
scrub) is optional.

## Paths

Resolve the skill's directory once (installed as a Claude Code plugin it is `"$CLAUDE_PLUGIN_ROOT"`):

```bash
SKILL_DIR=/absolute/path/to/remotion-terminal-replay   # the directory containing this SKILL.md
```

| Piece | What it is |
|---|---|
| `scripts/take.mjs` | The recorder: the `Take` API for story scripts and `node take.mjs run story.mjs` |
| `scripts/rhythm.mjs` | The human typing model: `delays(text, opts)`, `frames(text, start, fps, opts)` |
| `scripts/scrub.mjs` | Scrub a take into `capture.jsonl.gz`, and `audit` it |
| `scripts/claude-code.mjs` | `ready`, `slash`, `quit`, `BUSY`, and the card drivers `caretTo`, `decline`, `waitThrough`, `ASKS`, for stories that run `claude` |
| `scripts/explore.mjs` | Drive the panes by hand, a line of JS at a time, before writing a story |
| `scripts/at.mjs` | Print a take's markers, or a pane's numbered rows at a marker or time |
| `assets/` | Remotion: `TerminalScreen.tsx`, `capture.ts`, `useTake.ts`, `edl.ts`, `keystrokes.ts`, `SpeedBadge.tsx`, `ansi.ts`, `blocks.ts`, `rhythm.ts`, and `fonts/` (the bundled OFL fonts and `fonts.ts`) |

Scripts need node 18+, tmux 3.x and `script(1)`, and nothing from npm. Assets need only `react` and `remotion`,
and `fonts/` also `@remotion/fonts`.

## Workflow

1. **Write a story** (a `.mjs` file outside the skill, e.g. `stories/hello.mjs` in the video project). It exports
   `config` (sessions: size, cwd, env, cmd) and default-exports `async (take) => {…}` that types, waits and marks.
   Use a fresh `mktemp -d` as each pane's cwd, never a real repo. Read
   [references/recording.md](references/recording.md) for the API, tmux hygiene, waits and the rhythm model.

   ```js
   export const config = { sessions: { sh: { size: '80x12', cwd, cmd: ['bash', '--noprofile', '--norc'] } } };
   export default async (take) => {
     await take.waitFor('sh', /\$ $/m);
     take.mark('start');
     await take.type('sh', 'echo hello world\n');
     await take.waitFor('sh', /^hello world$/m);
     take.mark('echoed', 'echo prints its words');
     await take.sleep(800);
   };
   ```

2. **Explore first** when the program has menus, cards or prompts you haven't filmed. A story that sets the panes
   up and calls `explore(take, { dir })` runs each line you send and writes every pane's text after it:
   ```js
   import { explore } from '/path/to/remotion-terminal-replay/scripts/explore.mjs';
   import { ready } from '/path/to/remotion-terminal-replay/scripts/claude-code.mjs';
   export const config = { sessions: { main: { size: '144x36', cwd, cmd: ['claude'] } } };
   export default async (take) => { await ready(take, 'main'); await explore(take, { dir: 'out/explore' }); };
   ```
   Once the story reaches `explore()`, send it lines from another shell:
   ```bash
   node "$SKILL_DIR"/scripts/take.mjs run stories/explore.mjs --dir out/explore/take &
   node "$SKILL_DIR"/scripts/explore.mjs send out/explore "await take.keys('main', 'Tab'); await take.sleep(500)"
   node "$SKILL_DIR"/scripts/explore.mjs send out/explore "snap('menu')"     # menu-main.txt and .ansi
   node "$SKILL_DIR"/scripts/explore.mjs end out/explore
   ```
   Each `send` prints `ok:` or `ERR`, then every pane. In scope: `take`, `cc` (claude-code.mjs), `fs`, `dir`,
   `snap(label)`. For the price of one model turn it finds the pane size the widest screen needs, the keys a card
   takes, the prompts that will ask permission and how the model words its output, before a take is spent.
   The exploration's screens and take are raw (unscrubbed): keep them on the machine.

3. **Record a take**, as many as you need; keep the best:
   ```bash
   node "$SKILL_DIR"/scripts/take.mjs run stories/hello.mjs --dir out/takes/hello
   ```
   For Claude Code, start the pane with `record: false`, call `ready()` and then `take.record()`; see
   [references/claude-code.md](references/claude-code.md).

4. **Scrub and audit** (read [references/privacy.md](references/privacy.md) first). Put take-specific rules in
   `out/takes/hello/scrub.json`, then:
   ```bash
   node "$SKILL_DIR"/scripts/scrub.mjs out/takes/hello          # -> capture.jsonl.gz; exits 1 on any audit hit
   mkdir -p public/takes/hello && cp out/takes/hello/capture.jsonl.gz public/takes/hello/
   ```
   Ship only `capture.jsonl.gz`. Never commit the raw `capture.jsonl` or `run.json`.

5. **Install the replay pieces** into the Remotion project:
   ```bash
   mkdir -p src/replay && cp -R "$SKILL_DIR"/assets/. src/replay/
   ```

6. **Edit and compose.** Write the edit against the take's markers and on-screen text, then draw the frame at each
   output frame's source time. `at.mjs` shows what a pane held at any moment, for rows, crops and anchors:
   ```bash
   node "$SKILL_DIR"/scripts/at.mjs out/takes/hello                    # sessions, markers, length
   node "$SKILL_DIR"/scripts/at.mjs out/takes/hello sh echoed+500      # sh's rows 500 ms after "echoed"
   node "$SKILL_DIR"/scripts/at.mjs out/takes/hello sh t=2800 --ansi   # raw ANSI at 2.8 s
   ```
   After the first full cut, trim the dead time (idle before keys, waits after Enter, gaps before cards, holds)
   and keep one camera path per shot on output time, so trims never jump it.
   [references/editing.md](references/editing.md) has the anchor and segment reference, the full composition, the
   rules for cutting model time honestly and the trimming pass.
   ```tsx
   const take = useTake('takes/hello/capture.jsonl.gz', { fonts: loadFonts });   // from ./replay/fonts/fonts
   if (!take) return null;
   const ed = resolveEdit(take, edit, fps);
   const t = sourceTime(ed, frame, fps);
   const shot = frameAt(take, 'sh', t);
   // <TerminalScreen ansi={shot.ansi} cursor={shot.cursor} size={take.meta.sessions.sh} grid={…} fontFamily={MONO} />
   // <SpeedBadge edit={ed} frame={frame} sourceMs={t} />
   ```

7. **Add the camera and sound** from the sibling skills:
   - **remotion-scene-primitives**: wrap the screen in `WindowChrome` and tilt it with `TiltedPlane` (+
     `DepthOfField`); `findRow()` gives a row to aim a focus band or the camera's look point at, and
     `anchorFrame()` the output frame of a beat (null and a warning if the edit cut it).
   - **remotion-keyboard-sounds**: `const { at, text } = keystrokes(take, 'sh', ed, fps)` feeds `KeyClicks`
     directly, so each sound is the real key on its real frame. Keys in model segments stay silent; keys pressed in
     cut time come back in `warnings`, so a visible press never loses its click quietly.

8. **Check** before every full render (they are slow; stills are cheap): `calculateMetadata` throws on any
   `resolveEdit` or `keystrokes` warning; stills sheets at the times a note names; frame pairs on both sides of
   every internal cut; a per-frame camera and focus log from a pure frame function; the audit clean. After the
   render, loudnorm, then `ebur128` and `ffprobe` for the level and length. The recipes are in
   [references/editing.md](references/editing.md#checking).

## Fonts

The skill bundles them in `assets/fonts/`, all under the SIL Open Font License 1.1 with each licence beside its
files: **JetBrains Mono** (Regular, Bold, Italic) for the terminal; subsets of **Noto Sans Symbols 2**, **Noto Sans
Symbols** and **Noto Sans Math** for the glyphs JetBrains Mono lacks (`⏺ ⎿ ⏵ ✻ ✢ ✳ ✽ ⧉`); and **Inter** (variable,
Latin) for titles and captions. `fonts/fonts.ts` loads them with `@remotion/fonts` and exports `MONO` (the terminal
stack), `SANS` (Inter, with Symbols 2 for a `✳` in a window title) and `loadFonts`, a stable function to pass to
`useTake` so no frame renders before the fonts:

```ts
import { loadFonts, MONO } from './replay/fonts/fonts';
const take = useTake('takes/hello/capture.jsonl.gz', { fonts: loadFonts });
// <TerminalScreen … fontFamily={MONO} />
```

The `.woff2` imports resolve through Remotion's bundler; `fonts/woff2.d.ts` declares them for `tsc`. Needs
`npx remotion add @remotion/fonts`. Copy the `OFL-*.txt` files wherever the fonts go (the licence requires it). The
header of `fonts.ts` lists the subset ranges, cut with `pyftsubset <font> --unicodes=<ranges> --flavor=woff2`, if you
need more glyphs. `gridFor(fontSize)` assumes JetBrains Mono's 0.6 em advance; pass `cellRatio` for another font.

## TerminalScreen

- **Captured frame**: `ansi` (+ `size`, `cursor`, `blink`): every cell drawn at once, exactly as recorded. Colours
  come from `ansi.ts`' `THEME` (swap it for your palette); 256-colour and truecolor pass through.
- **Synthetic screen**: `rows` (lines you write, ANSI allowed) with `schedule` (a frame per cell: a cell-by-cell
  reveal), `typed` (text typed at a position on given frames, e.g. from `frames()` in `rhythm.ts`), `hide`,
  `cursor` and `scramble` (a colour: cells flicker through glyphs before settling; null fades them in).
- Block elements and light box lines are drawn as rects, so bars and borders meet without seams at any scale.
- `fitGrid(cols, rows, width, height)` sizes the grid to a box.

## Rules

- **Real, or nothing.** Never retype, reorder or edit what a program printed. Cut, speed (with the badge) or hold.
- **Never touch the person's own tmux sessions**: every call is `tmux -L <private socket> -f /dev/null`.
- **Claude Code runs as the person runs it**: their `claude`, their config. Never pass `--model`, never write their
  settings files from a story, never answer a permission prompt with allow.
- **Audit before anything leaves the machine.** A hit means fix and scrub again, not ship.

## Tests

```bash
node --test "$SKILL_DIR"/scripts/test/*.test.mjs
```

They cover the rhythm model (determinism, every pattern's range, `rhythm.ts` equals `rhythm.mjs`), the edit
(anchors, `resolveEdit`, `sourceTime`/`outputFrame` round-trip, `anchorFrame`, `keystrokes` and its dropped-key
warnings), scrub and audit, the recorder's finalise, `at.mjs`, and the card drivers. They load the `.ts` assets
directly, so they need node 22.18+ (type stripping).
