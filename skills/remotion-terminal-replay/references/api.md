# API

The public surface of remotion-terminal-replay 2.x. Anything not listed here is internal and may change in a minor
version. The skill imports from no other skill. It talks to other skills only through the plain data described
below ([KeyStroke](#keystroke), and a `TerminalScreen` you place inside someone else's frame).

- [Remotion assets](#remotion-assets): `assets/index.ts`
- [KeyStroke](#keystroke): the key contract
- [Anchors](#anchors): the EDL anchor grammar
- [capture.jsonl](#capturejsonl): the line schema
- [The recorder](#the-recorder): `scripts/take.mjs` for story scripts
- [CLIs](#clis): usage and exit codes
- [Fonts](#fonts): the bundled fonts, loading and subsetting them
- [TerminalScreen](#terminalscreen): captured and synthetic screens
- [Tests](#tests): what they cover and how to run them

## Remotion assets

Copy `assets/` into the project (`src/replay/`) and import from the barrel:

```ts
import { useTake, resolveEdit, sourceTime, frameAt, keystrokes, TerminalScreen, SpeedBadge, loadFonts, MONO } from './replay';
```

The barrel needs `react`, `remotion` and `@remotion/fonts`. `capture.ts`, `edl.ts` and `keystrokes.ts` import none
of them, so node scripts and tests (and `calculateMetadata`) can load those files directly.

### The take

```ts
type SessionMeta = { cols: number; rows: number };
type Meta   = { t: 0; kind: 'meta'; version?: number; sessions: Record<string, SessionMeta>; interval?: number; started?: string };
type Frame  = { t: number; kind: 'frame'; session: string; ansi: string; cursor?: [col: number, row: number] };
type Key    = { t: number; kind: 'key'; session: string; key: string; hold?: number; repeat?: boolean };  // take.nav: hold ms, OS repeats
type Marker = { t: number; kind: 'marker'; beat: string; caption?: string };
type Take   = { name: string; meta: Meta; frames: Record<string, Frame[]>; keys: Key[]; markers: Marker[]; end: number };

parseTake(text: string, name?: string): Take                 // capture.jsonl text; torn lines skipped
fetchTakeText(url: string): Promise<string>                  // plain or gzip (by magic bytes)
loadTake(url: string, name?: string): Promise<Take>          // fetched and parsed once per URL
useTake(src: string, opts?: { fonts?: () => Promise<unknown>; timeoutInMilliseconds?: number }): Take | null
frameAt(take, session, t): Frame | null                      // latest frame with frame.t <= t (the first, before it)
frameText(take, frame): string[]                             // plain rows, tabs expanded, padded to the session's rows
```

`useTake` resolves `src` with `staticFile` unless it is a URL, holds the render (`delayRender`) until the take and
`fonts` have loaded, and cancels the render with the reason on failure. All times are source ms since
`take.record()`.

### The edit

```ts
type Segment = { id: string; from: Anchor; to?: Anchor; hold?: number; speed?: number; fit?: number; model?: boolean; caption?: string };
type Edit<S extends Segment = Segment> = { segments: S[] };
type ResolvedSegment<S> = S & { srcStart: number; srcEnd: number; rate: number; outStart: number; outFrames: number; captionText: string };
type ResolvedEdit<S> = { segments: ResolvedSegment<S>[]; frames: number; warnings: string[] };

resolveAnchor(take, a: Anchor): number | null                 // source ms, or null when the take has no such moment
resolveEdit<S>(take, edit: Edit<S>, fps): ResolvedEdit<S>     // a segment with a missing anchor is skipped + warned
segmentAt(edit, f): { seg; index }                            // clamped to the first/last; throws on an empty edit
sourceTime(edit, f, fps): number                              // source ms on screen at output frame f
outputFrame(edit, t, fps): { frame; rate; model } | null      // null when t was cut (or only held)
anchorFrame(take, edit, a, fps, warnings?): number | null     // output frame of a beat; null + warning if cut
findRow(take, session, seg, text, times?): number | null      // row holding text near the segment's end
```

`hold` is output seconds; `fit` is output seconds (never slower than 1×, and it wins over `speed`); `rate` is
source ms per output ms (0 for a hold). Extra segment fields ride along through `resolveEdit<S>`.

### Rows

```ts
type RowMatch = RegExp | string | ((text: string, row: number) => boolean);   // a string matches as a substring
type FollowRowOptions = { from?: number; ease?: number; easing?: (p: number) => number; last?: boolean };

rowAt(take, session, t, match, { last? }): number | null      // 0-based row matching at source time t
followRow(take, session, t, match, opts): number | null       // a fractional row that eases to each new row
```

`followRow` starts on the row matched at `from` (source ms, default 0; pass the shot's first `srcStart`). Each time
the matched row changes on a captured frame it eases from wherever it had got to, over `ease` ms (default 200,
ease-in-out cubic). It returns null until something has matched. It depends only on `(t, from)`, so a trim never
jumps it. Multiply by `grid.line` to aim a camera or a focus band.

### Keys

```ts
keystrokes(take, session: string | '*', edit, fps, opts?: { maxRate?: number; skipModel?: boolean; warn?: boolean }):
  { strokes: KeyStroke[]; dropped: { session; key; t }[]; warnings: string[] }
codeForKey(tmuxName: string): string                          // a W3C KeyboardEvent.code, or 'Unidentified'
TMUX_CODE: Readonly<Record<string, string>>                   // tmux name -> code
```

- **strokes.** Each stroke has `frame` (output frame) set, `code`, and `key` (the tmux name), in time order.
- **Silent keys.** Keys in `model` segments (`skipModel`, default true) or in segments faster than `maxRate`
  (default 2) play no sound.
- **Trimmed keys.** Keys before the first segment or after the last are dropped without a word.
- **Cut keys.** A key inside the edit whose moment was cut goes into `dropped`, plus one warning per run. These are
  also logged to `console.warn` unless `warn: false`.

`codeForKey`:

| Logged key | Code |
|---|---|
| a letter (`a`, `A`) | `KeyA` |
| a digit | `Digit0`…`Digit9` |
| a US-layout symbol, shifted or not | its key: `-`/`_` `Minus`, `?`/`/` `Slash`, `!` `Digit1`, `"` `Quote`… |
| `' '`, `'\n'`, `'\t'` | `Space`, `Enter`, `Tab` |
| `Enter` `BSpace` `Tab` `BTab` `Space` `Escape` | `Enter` `Backspace` `Tab` `Tab` `Space` `Escape` |
| `Up` `Down` `Left` `Right` | `ArrowUp` `ArrowDown` `ArrowLeft` `ArrowRight` |
| `Home` `End` `PageUp`/`PPage` `PageDown`/`NPage` | `Home` `End` `PageUp` `PageDown` |
| `DC` `IC` `F1`…`F12` | `Delete` `Insert` `F1`…`F12` |
| `C-x`, `M-x`, `C-M-Up` (chords) | the code of the last key (`KeyX`, `ArrowUp`) |
| `⌘V` (a paste) | `KeyV` |
| anything else (`é`, `⏺`, `F13`) | `Unidentified` |

### Drawing

- **`TerminalScreen`.** Takes either `{ ansi, size?, cursor?, blink? }` (a captured frame, drawn exactly) or
  `{ rows, schedule?, typed?, hide?, cursor?, scramble? }` (a synthetic screen). Both modes also take
  `{ grid, fontFamily?, theme?, background?, style? }`.
- **Grids.** `gridFor(fontSize, { cellRatio?, lineRatio? })` and `fitGrid(cols, rows, width, height)` give a `Grid`.
  `MONO_DEFAULT` is a system monospace stack.
- **`SpeedBadge`.** Takes `{ edit, frame, sourceMs, scale?, minRate?, anySpeed?, fontFamily?, colors?, style? }`. It
  shows only while a `model` segment plays faster than `minRate` (1.3).
- **Theme.** `THEME` (`Theme`) is the ANSI palette. Pass your own as `theme`.
- **Fonts.** `loadFonts()` (a stable function for `useTake`'s `fonts`), `MONO` (the terminal stack) and `SANS`
  (Inter).

## KeyStroke

The key contract, defined in `assets/keystrokes.ts` between `// <KeyStroke>` marker lines. keyboard-sounds keeps
an identical copy, and the repo's `scripts/check-vendored.mjs` fails if the two drift.

```ts
/** One key press. `code` is a W3C KeyboardEvent.code ('KeyA', 'Digit1', 'Space', 'Enter', 'Backspace', 'Tab', 'ArrowUp', 'Escape', 'Home', 'End', 'PageUp', 'PageDown', 'Delete', ...) or 'Unidentified'. `key` is the original name, for debugging. Give `frame` (with an fps) or `t` (seconds). `hold` is how long the key stayed down, press to release, in milliseconds (a held arrow's whole hold); without it the player picks a dwell. */
export type KeyStroke = { frame?: number; t?: number; code: string; key?: string; hold?: number };
```

`keystrokes()` always sets `frame` (output frames at the edit's fps) and `key`, never `t`. To hand strokes to a
tool outside Remotion, write them as JSON: `JSON.stringify(strokes)`. Or convert them to seconds first, with
`strokes.map(({ frame, ...s }) => ({ ...s, t: frame! / fps }))`.

## Anchors

Where a segment starts or ends. `resolveAnchor` returns source ms, or null.

```
Anchor  := String | { t: ms } | { beat: Name, offset?: ms } | { any: Anchor[] }
         | { after: Anchor, session: Name, text: string | string[], offset?: ms }
String  := Base | Base Offset
Base    := 'start' | 'end' | MarkerBeat
Offset  := ('+' | '-') Number ('ms' | 's')          e.g. 'ready-0.6s', 'sent+800ms', 'end-2s'
```

- **`'start'` and `'end'`.** These are reserved: `'start'` is 0 and `'end'` is `take.end` (the last `t` in the
  file). `take.mark()` refuses them as beat names, so they can never mean a marker. Mark the moment a story is
  ready as `'ready'`.
- **A marker beat.** It resolves to the first marker with that beat. A beat may contain `-` (`'step-2'`). An offset
  is recognised only with a unit, so `'step-2'` is a beat and `'step-2s'` is 2 s before `'step'`.
- **`{ after, session, text }`.** It resolves to the first frame of `session`, at or after `after`, where `text`
  (or any of several) shows *more often* than on the frame before. This is "when X appears", even if X was already
  on screen once.
- **`{ any }`.** It resolves to the first of its anchors that the take has.

`scripts/at.mjs` reads string anchors with exactly this grammar and meaning. It also accepts `t=MS` and `Ns` for
absolute times.

## capture.jsonl

One JSON object per line. After `stop()` (or `finalise`) the meta line comes first and every other line is sorted
by `t` (stable). `t` is integer ms since `take.record()`. `scrub.mjs` writes the shipped `capture.jsonl.gz`: the
same lines, scrubbed, with `wait` lines dropped.

| `kind` | Fields | Written |
|---|---|---|
| `meta` | `t: 0`, `version: 1`, `sessions: { name: { cols, rows } }`, `interval` (poll ms), `started` (ISO time) | once, first |
| `frame` | `session`, `ansi` (`capture-pane -e -p`: the visible screen with SGR escapes, rows joined by `\n`), `cursor?: [col, row]` | when a pane's text or cursor changed; no `cursor` while the app hides it |
| `key` | `session`, `key` | every key the script sent |
| `marker` | `beat`, `caption?` | `take.mark()` or `take.mjs mark` |
| `wait` | `session?`, `what`, `ok`, `ms` | each wait that ended (raw takes only) |

`key` is one of three things:

- a character as typed (`'e'`, `'?'`, `' '`);
- a tmux key name (`Enter`, `Escape`, `Tab`, `BTab`, `BSpace`, `Space`, `Up`, `Down`, `Left`, `Right`, `Home`,
  `End`, `PageUp`, `PageDown`, `DC`, `IC`, `F1`…`F12`), or a chord (`C-c`, `M-x`);
- `'⌘V'` for one paste.

A typed `'\n'` is logged as `Enter`, and a typo's fix as `BSpace`.

```
{"t":0,"kind":"meta","version":1,"sessions":{"sh":{"cols":80,"rows":12}},"interval":100,"started":"2026-11-26T10:00:00.000Z"}
{"t":262,"kind":"key","session":"sh","key":"e"}
{"t":304,"kind":"frame","session":"sh","ansi":"$ e\n\n…","cursor":[3,0]}
{"t":2792,"kind":"marker","beat":"echoed","caption":"echo prints its words"}
{"t":2792,"kind":"wait","session":"sh","what":"sh ~ /^hello world$/m","ok":true,"ms":10}
```

Readers must skip a torn last line (a take still being written). `parseTake` and `at.mjs` both do. A frame missing
`cursor` means "no cursor drawn", not "unchanged".

## The recorder

`scripts/take.mjs` exports `Take`, `TakeError`, `finalise`, `newMatches`, `paneBelow`, `paintBody`, `ENV_ALLOW`,
`RESERVED_BEATS`, `MAX_TIMEOUT` and `storyHelpers`. [recording.md](recording.md#the-take-api) has the full table. The contract
points:

- **Timeouts are seconds.** This covers every wait's `timeout`, and `waitPaint`'s `quiet` and `waitIdle`'s
  `quietSec`. Over `MAX_TIMEOUT` (600) throws `TakeError: timeout 30000 is over 600: the timeout is in seconds, not
  ms`. `take.sleep(ms)` and `keys(…, { gap })` are milliseconds.
- **Reserved beats.** `mark(beat, caption?)` throws on `'start'` and `'end'`, and before `record()`.
- **Keys.** `type(name, text, rhythm?)` sends one key per character with the [rhythm model](recording.md#the-rhythm-model).
  `keys(name, ...names, { gap }?)` takes the tmux names above, chords, or one character, at an even gap.
  `nav(name, ...names, opts?)` times them with `navDelays()` (taps, scanning, held arrows, verify pauses; see
  [recording.md](recording.md#navigating-a-tui)) and logs each press's `hold` and a hold's repeats as `repeat: true`.
  `paste(name, text)` logs one `⌘V`.
- **Failures.** A timed-out wait throws `TakeError` with the pane's text. `run` then finalises the take with
  `status: "aborted"`.
- **Story helpers.** `run` calls a story as `default(take, helpers)`, and a function `config` as
  `config(helpers)`. `helpers` is `storyHelpers()`: a frozen `{ cc, explore, rhythm, skillDir }`, with `cc` the
  `claude-code.mjs` module, `explore` the `explore()` function, `rhythm` the `rhythm.mjs` module and `skillDir` the
  skill's absolute path. A story takes what it needs from there instead of importing by path.

`scripts/claude-code.mjs` exports `ready`, `slash`, `quit`, `caretTo`, `decline`, `waitThrough`, `BUSY`, `READY`
and `ASKS` ([claude-code.md](claude-code.md)). `scripts/rhythm.mjs` exports `delays`, `times`, `frames`,
`navDelays`, `resolve`, `PRESETS`, `RANGES`, `BIGRAMS`, `TRIGRAMS`, `COMMON`, `FAMILIAR` and `FLAGS`.

## CLIs

Every script prints its usage and exit codes with `--help` (exit 0). All are node 18+, with no npm packages.

| Command | Exit codes |
|---|---|
| `take.mjs run story.mjs [--dir DIR] [--keep]` | 0 finished; 1 story threw or a wait timed out (take still finalised); 2 usage or setup; 130 interrupted |
| `take.mjs mark <dir> <beat> [caption…]` | 0 written (or no take recording there: a no-op); 2 usage or a reserved beat |
| `scrub.mjs <take-dir \| capture.jsonl> [--config F] [--out F]` | 0 scrubbed and clean; 1 audit hit; 2 usage, unreadable take, bad config |
| `scrub.mjs audit <take-dir \| file> [--config F] [--lines]` | 0 clean; 1 audit hit; 2 as above |
| `at.mjs TAKE [SESSION [WHEN]] [--ansi]` | 0 printed; 1 no such anchor, or no frame there; 2 usage or unreadable take |
| `explore.mjs send <dir> "<js>"` / `explore.mjs end <dir>` | 0 delivered (a failing line prints `ERR`); 1 nothing running, or no result in 300 s; 2 usage |
| `rhythm.mjs "text" [--preset P] [--m MS] [--cps N] [--seed S] [--typos P] [--thinking K] [--fps F] [--times]`, `rhythm.mjs --nav "Down Down Enter" [--scan]` | 0 JSON printed; 2 usage |
| `claude-code.mjs` | a library: `--help` 0, anything else 2 |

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

## Tests

```bash
node --test "$SKILL_DIR"/scripts/test/*.test.mjs
```

They cover the rhythm model (determinism, typos fixed back to the text, the CLI, `rhythm.ts` equals `rhythm.mjs`;
its statistics are tested in keyboard-sounds), the edit (anchors, `resolveEdit`, `sourceTime`/`outputFrame`
round-trip, `anchorFrame`, `rowAt`/`followRow`), `keystrokes` and the `codeForKey` table, the recorder's guards
(reserved beats, timeouts in seconds), finalise, the story helpers `run` passes (an end-to-end `run` when tmux is
installed), scrub and audit, `at.mjs` (anchors read exactly as the edit reads them) and the card drivers. They load
the `.ts` assets directly, so they need node 22.18+ (type stripping).
