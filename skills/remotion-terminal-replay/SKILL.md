---
name: remotion-terminal-replay
description: Use when a Remotion video should show a real terminal or Claude Code session instead of a mock-up, when recording a CLI demo for Remotion, when asked to "record a take", "replay a tmux session", "capture a terminal for a video", "cut model time" or "type like a human" in a video, or when scrubbing a terminal recording of home paths, usernames, hostnames and secrets before publishing. Records any CLI in a private tmux server with a seeded human typing rhythm, scrubs and audits the take, and replays it frame-exact with an honest edit list, a speed badge and logged keys for key sounds. Not for a mocked or stylised terminal (use remotion-scene-primitives' terminal-reveal), and not for screen recordings outside Remotion.
license: MIT
compatibility: Node.js 18+, tmux 3.x and script(1) for the recorder scripts (verified on macOS; Linux untested), no npm packages; Node.js 22.18+ for the tests (TypeScript type stripping); react, remotion and @remotion/fonts for the Remotion assets.
---

<!-- Last reviewed: 2026-11-27 -->

# Remotion terminal replay

This skill films a real terminal session instead of mocking one up. A story script types into real programs in a
private tmux server and everything lands in one `capture.jsonl`, which is scrubbed, audited and replayed
frame-exact in Remotion through an edit decision list. It works for any terminal program; the Claude Code layer is
optional.

## Paths

`$SKILL_DIR` below is the skill's directory: the directory this SKILL.md was loaded from (in a Claude Code
plugin, `${CLAUDE_PLUGIN_ROOT}`). It is a placeholder: write the absolute path in its place in each command, for
example

```bash
node /absolute/path/to/remotion-terminal-replay/scripts/scrub.mjs out/takes/hello
```

Do not set a shell variable (`SKILL_DIR=...; node "$SKILL_DIR"/...`) or chain commands: Claude Code cannot check a
command that sets a variable, so it needs approval every time.

| Piece | What it is |
|---|---|
| `scripts/take.mjs` | The recorder: the `Take` API for story scripts and `node take.mjs run story.mjs` |
| `scripts/rhythm.mjs` | The human typing model: `delays(text, opts)`, `times`, `frames(text, start, fps, opts)`, `navDelays(keys, opts)`; presets `considered`/`fluent`/`fast` |
| `scripts/scrub.mjs` | Scrub a take into `capture.jsonl.gz`, and `audit` it |
| `scripts/claude-code.mjs` | `ready`, `slash`, `quit`, `BUSY`, and the card drivers `caretTo`, `decline`, `waitThrough`, `ASKS`, for stories that run `claude` |
| `scripts/explore.mjs` | Drive the panes by hand, a line of JS at a time, before writing a story |
| `scripts/at.mjs` | Print a take's markers, or a pane's numbered rows at a marker or time |
| `assets/` | Remotion: import from `index.ts` (the public surface, [API](#api)); behind it `TerminalScreen.tsx`, `capture.ts`, `useTake.ts`, `edl.ts`, `keystrokes.ts`, `SpeedBadge.tsx`, `ansi.ts`, `blocks.ts`, `rhythm.ts` and `fonts/` (the bundled OFL fonts) |

Each script prints its usage and exit codes with `--help`. The skill imports nothing from other skills.

**Stories never import from the skill.** `take.mjs run` calls the story as `default(take, helpers)` (and a
function `config` as `config(helpers)`), with `helpers = { cc, explore, rhythm, skillDir }`: `cc` is
`claude-code.mjs`, `explore` is `explore.mjs`'s `explore()`, `rhythm` is `rhythm.mjs`. So a story file can live
anywhere and works wherever the skill is installed.

## Workflow

1. **Write a story** (a `.mjs` file outside the skill, e.g. `stories/hello.mjs` in the video project). It exports
   `config` (sessions: size, cwd, env, cmd) and default-exports `async (take, helpers) => {…}` that types, waits and
   marks. Use a fresh `mktemp -d` as each pane's cwd, never a real repo. Read
   [references/recording.md](references/recording.md) for [the Take API](references/recording.md#the-take-api),
   tmux hygiene, waits and the rhythm model.

   ```js
   export const config = { sessions: { sh: { size: '80x12', cwd, cmd: ['bash', '--noprofile', '--norc'] } } };
   export default async (take) => {
     await take.waitFor('sh', /\$ $/m);
     take.mark('ready');                 // not 'start' or 'end': see Gotchas
     await take.type('sh', 'echo hello world\n');
     await take.waitFor('sh', /^hello world$/m);
     take.mark('echoed', 'echo prints its words');
     await take.sleep(800);
   };
   ```
   `type()` takes a rhythm preset: `fluent` (the default, a known command, ≈7 chars/s heard), `considered` for a
   prompt being composed (≈5), `fast` (≈8.7); typo episodes are on at the preset's rate (`typos: 0` for none).
   `take.nav(name, 'Down', 'Down', 'Enter')` moves through menus like a person, holding an arrow for long runs
   ([navigating a TUI](references/recording.md#navigating-a-tui)).

2. **Explore first** when the program has menus, cards or prompts you haven't filmed. A story that sets the panes
   up and calls `explore(take, { dir })` runs each line you send and writes every pane's text after it:
   ```js
   export const config = { sessions: { main: { size: '144x36', cwd, cmd: ['claude'] } } };
   export default async (take, { cc, explore }) => {
     await cc.ready(take, 'main');
     await explore(take, { dir: 'out/explore' });
   };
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
   For Claude Code, start the pane with `record: false`, call `cc.ready()` and then `take.record()`; read
   [references/claude-code.md](references/claude-code.md).

4. **Scrub and audit** (read [references/privacy.md](references/privacy.md) first). Put take-specific rules in
   `out/takes/hello/scrub.json`, then:
   ```bash
   node "$SKILL_DIR"/scripts/scrub.mjs out/takes/hello          # -> capture.jsonl.gz; exits 1 on any audit hit
   mkdir -p public/takes/hello
   cp out/takes/hello/capture.jsonl.gz public/takes/hello/
   ```
   Ship only `capture.jsonl.gz`. Never commit the raw `capture.jsonl` or `run.json`.

5. **Install the replay pieces** into the Remotion project:
   ```bash
   mkdir -p src/replay
   cp -R "$SKILL_DIR"/assets/. src/replay/
   ```

6. **Edit and compose.** Write the edit against the take's markers and on-screen text, then draw the frame at each
   output frame's source time. `at.mjs` shows what a pane held at any moment, for rows, crops and anchors:
   ```bash
   node "$SKILL_DIR"/scripts/at.mjs out/takes/hello                    # sessions, markers, length
   node "$SKILL_DIR"/scripts/at.mjs out/takes/hello sh echoed+500ms    # sh's rows 500 ms after "echoed"
   node "$SKILL_DIR"/scripts/at.mjs out/takes/hello sh t=2800 --ansi   # raw ANSI at 2.8 s
   ```
   After the first full cut, trim the dead time (idle before keys, waits after Enter, gaps before cards, holds)
   and keep one camera path per shot on output time, so trims never jump it.
   [references/editing.md](references/editing.md) has the segment reference, the full composition,
   [cutting model time honestly](references/editing.md#cutting-model-time-honestly) and
   [the trimming pass](references/editing.md#trimming-dead-time); the anchor grammar is in
   [api.md#anchors](references/api.md#anchors).
   ```tsx
   import { useTake, resolveEdit, sourceTime, frameAt, TerminalScreen, SpeedBadge, loadFonts, MONO } from './replay';
   const take = useTake('takes/hello/capture.jsonl.gz', { fonts: loadFonts });
   if (!take) return null;
   const ed = resolveEdit(take, edit, fps);
   const t = sourceTime(ed, frame, fps);
   const shot = frameAt(take, 'sh', t);
   // <TerminalScreen ansi={shot.ansi} cursor={shot.cursor} size={take.meta.sessions.sh} grid={…} fontFamily={MONO} />
   // <SpeedBadge edit={ed} frame={frame} sourceMs={t} />
   ```

7. **Integrate: camera and sound.** Other skills plug in through plain data, never imports:
   - **Cut in on action.** Open each shot early enough that the screen is visibly changing on its first frame,
     then render a still of that frame and of the frame before the beat to confirm they differ. How early depends
     on the take; for example `from: 'ready-0.6s'` rather than `from: 'ready'` (an offset needs its unit, `s` or
     `ms`). Internal cuts stay on still frames. See [editing.md#cut-in-on-action](references/editing.md#cut-in-on-action).
   - **remotion-scene-primitives**: put `TerminalScreen` in a shot's content slot (`WindowChrome`, `TiltedPlane`,
     `DepthOfField`). `findRow()`, `rowAt()` and `followRow()` give a row to aim a focus band or the camera at, and
     `anchorFrame()` the output frame of a beat (null and a warning if the edit cut it).
   - **keyboard-sounds**: `const { strokes } = keystrokes(take, 'sh', ed, fps)` gives `KeyStroke[]` (`{ frame,
     code, key }`, `code` a W3C `KeyboardEvent.code`; the contract is in [api.md#keystroke](references/api.md#keystroke)),
     and `<KeyClicks strokes={strokes} pack="sfx/keys/…" />` plays each real key on its real frame.

8. **Check** before every full render (they are slow; stills are cheap): `calculateMetadata` throws on any
   `resolveEdit` or `keystrokes` warning; a still of each shot's first frame; stills sheets at the times a note
   names; frame pairs on both sides of every internal cut; a per-frame camera and focus log from a pure frame
   function; the audit clean. After the render, loudnorm, then `ebur128` and `ffprobe` for the level and length.
   The recipes are in [editing.md#checking](references/editing.md#checking).

## Gotchas

- **A static first frame reads as a paused film.** A marker lands just after the screen settled, so a shot that
  opens exactly on it shows a still terminal. Open earlier (step 7) and check a still of each shot's first frame:
  it must differ from the frame before the beat.
- **Keys in cut time warn, and the warning matters.** A key pressed inside the edit whose moment was cut (between
  two segments, or under a hold) plays no sound and comes back in `keystrokes().warnings`. If the viewer sees it
  pressed (Enter on an approval), move the segment edge. Throw on warnings in `calculateMetadata` so none renders
  quietly. Keys in `model` segments are silent on purpose.
- **Wait timeouts are seconds.** Every `timeout`, `quiet` and `quietSec` is in seconds, and a value over 600
  throws (`timeout 30000 is over 600: the timeout is in seconds, not ms`). `take.sleep(ms)` and `keys(…, { gap })`
  are milliseconds.
- **`start` and `end` are reserved.** `take.mark('start')` and `take.mark('end')` throw: the edit reads them as the
  take's ends. Mark the opening beat `'ready'`.
- **Anchor offsets need a unit.** `'sent+800ms'` and `'ready-0.6s'` are offsets; `'step-2'` is a beat named
  `step-2`, not 2 ms before `step`.
- **`anchorFrame()` returns null for a cut beat.** Never turn that null into 0 or the shot's start; move the
  segment edge or key the move to another beat.

## Rules

- **Real, or nothing.** Never retype, reorder or edit what a program printed. Cut, speed (with the badge) or hold.
- **Never touch the person's own tmux sessions**: every call is `tmux -L <private socket> -f /dev/null`.
- **Claude Code runs as the person runs it**: their `claude`, their config. Never pass `--model`, never write their
  settings files from a story, never answer a permission prompt with allow.
- **Audit before anything leaves the machine.** A hit means fix and scrub again, not ship.

## API

The public surface is `assets/index.ts`: the take (`parseTake`, `loadTake`, `frameAt`, `frameText`, `useTake`), the
edit (`resolveEdit`, `resolveAnchor`, `sourceTime`, `outputFrame`, `segmentAt`, `anchorFrame`), the row helpers
(`findRow`, `rowAt`, `followRow`), the keys (`keystrokes`, `codeForKey`, `TMUX_CODE`, the `KeyStroke` type), and
`TerminalScreen`, `SpeedBadge`, `THEME` and the fonts. Anything not in [references/api.md](references/api.md) is
internal. 2.0 broke the 1.x key API; [CHANGELOG.md](CHANGELOG.md) has the migration.

## References

- [references/recording.md](references/recording.md): read when writing a story. The Take API, tmux hygiene, the
  [rhythm model](references/recording.md#the-rhythm-model), [navigating a TUI](references/recording.md#navigating-a-tui)
  and waits.
- [references/claude-code.md](references/claude-code.md): read when a story runs `claude`. Trust, ready, typing,
  permission prompts, cards and the preset scrub.
- [references/privacy.md](references/privacy.md): read before a take leaves the machine. What scrub and audit do.
- [references/editing.md](references/editing.md): read when writing the edit. Segments, cutting model time,
  trimming, the composition and [checking](references/editing.md#checking).
- [references/api.md](references/api.md): read for a signature or contract:
  [anchors](references/api.md#anchors), [KeyStroke](references/api.md#keystroke),
  [capture.jsonl](references/api.md#capturejsonl), [the recorder](references/api.md#the-recorder),
  [CLIs](references/api.md#clis) and their exit codes. Also read it when loading or subsetting the bundled
  [fonts](references/api.md#fonts), when drawing a synthetic screen with
  [TerminalScreen](references/api.md#terminalscreen), or when running [the tests](references/api.md#tests).
