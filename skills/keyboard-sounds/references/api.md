# keyboard-sounds API (2.0)

Everything public. The TypeScript assets are pure (no Remotion) except `KeyClicks.tsx`, use only erasable syntax,
and import each other without extensions, so they work in a bundler and in node 22.18+ (via `scripts/ts-hook.mjs`).

## Contents

- [Types](#types-assetskeycodests-assetsplants)
- [Functions](#functions)
- [`<KeyClicks>`](#keyclicks-assetskeyclickstsx-remotion--remotionmedia)
- [`scripts/mix-keys.mjs`](#scriptsmix-keysmjs-node-2218-ffmpeg)
- [`scripts/cut-pack.mjs`](#scriptscut-packmjs-node-18-ffmpeg)

## Types (`assets/keycodes.ts`, `assets/plan.ts`)

```ts
/** One key press. `code` is a W3C KeyboardEvent.code ('KeyA', 'Digit1', 'Space', 'Enter', 'Backspace', 'Tab', 'ArrowUp', 'Escape', 'Home', 'End', 'PageUp', 'PageDown', 'Delete', ...) or 'Unidentified'. `key` is the original name, for debugging. Give `frame` (with an fps) or `t` (seconds). `hold` is how long the key stayed down, press to release, in milliseconds (a held arrow's whole hold); without it the player picks a dwell. */
export type KeyStroke = { frame?: number; t?: number; code: string; key?: string; hold?: number };

export type PlanOptions = {
  fps?: number;              // needed when a stroke gives `frame`
  volume?: number;           // press level 0–1, default 0.7
  spread?: number;           // press levels fall in [1 − spread, 1] × volume, default 0.2; Space and Enter at 1
  hold?: [number, number];   // press-to-release ms, uniform, for strokes without `hold` (default: the dwell model)
  seed?: string;             // default 'keys'
  fallback?: string;         // played for a code the pack lacks or 'Unidentified', default 'KeyJ'
};

export type Click = { t: number; file: string; gain: number; code: string; edge: 'down' | 'up' };
export type PackCodes = { codes?: string[] | null; silent?: string[] } | string[] | null;   // a keys.json works; null: every code exists
```

`KeyStroke` is the contract with other tools (a terminal recorder emits it). It sits between `// <KeyStroke>` and
`// </KeyStroke>` marker lines so the repo's `scripts/check-vendored.mjs` can compare copies.

## Functions

```ts
// keycodes.ts
codeForChar(ch: string): string | null
```
The US-layout code a character is typed with: letters `KeyA`…, digits `Digit0`…, shifted symbols share their key
(`!` → `Digit1`, `?` → `Slash`), `' '` `Space`, `'\n'` `Enter`, `'\t'` `Tab`, `'\b'` `Backspace`. Anything else
(emoji, accented letters, several characters) is `null`.

```ts
// plan.ts
planClicks(strokes: KeyStroke[], pack: PackCodes, opts?: PlanOptions): Click[]
strokeTime(stroke: KeyStroke, fps?: number): number   // t, else frame / fps; throws without either
random01(key: string): number                          // the seeded [0, 1) used for levels and holds
dwellFor(code: string, key: string): number            // a seeded dwell: DWELL[code] (100 default) × exp(0.25·N), 45–250 ms
DWELL: Record<string, number>                          // Backspace 75, Enter 115, ShiftLeft/Right 180
```
Two clicks per stroke, in stroke order: the press at the stroke's time and the release after the stroke's own
`hold` (ms) when it has one, else a draw from `opts.hold`, else `dwellFor(code)`, at 80% of the press's gain.
Releases may land after the next stroke's press. `file` is relative to the pack folder (`ArrowUp-down.wav`); `code` is the code actually played
(after fallback). Level and hold come from `random01(`${seed}-${index}-level|hold`)`, so they are fixed per seed and
stroke index. Throws when a stroke has no time, or a `frame` without `opts.fps`.

```ts
// typing.ts
type Rhythm = Omit<RhythmOptions, 'typos'>   // preset (default 'fluent'), m, cps, seed (default 'typing'), thinking, familiar, drift, correlation, lead
type RhythmArg = Rhythm | Preset | string    // a preset name, else a string is the seed
typingFrames(text: string, startFrame: number, fps: number, rhythm?: RhythmArg): number[]
typedStrokes(text: string, startFrame: number, fps: number, rhythm?: RhythmArg): KeyStroke[]
navStrokes(keys: string[], startFrame: number, fps: number, opts?: NavOptions): KeyStroke[]
```
`typingFrames` gives the frame of each character, the first a lead-in (max(300 ms, 2.5m), or `lead`) after
`startFrame`; `typedStrokes` gives the same frames as
`{ frame, t, code: codeForChar(ch) ?? 'Unidentified', key: ch, hold }`, with `t` in seconds to the millisecond
(`startFrame / fps` plus the key's time) and `hold` its dwell. Neither types a slip: for typos use `times()`.
`navStrokes` takes tmux or W3C key names (`'Down'`, `'ArrowDown'`, `'Enter'`, `'Esc'`, `'C-c'`) and gives one stroke
per real press: a held arrow is one stroke whose `hold` spans the hold.

```ts
// rhythm.ts (the typing model; canonical copy, vendored into remotion-terminal-replay)
type Preset = 'considered' | 'fluent' | 'fast'
type RhythmOptions = { preset?; m?; cps?; seed?; thinking?; typos?; familiar?; drift?; correlation?; lead? }
delays(text: string, opts?: RhythmOptions): { keys: string[]; gaps: number[]; why: string[][]; total: number }
times(text: string, opts?: RhythmOptions): Delays & { t: number[]; dwell: number[]; shift: ({ down: number; up: number } | null)[] }
frames(text: string, startFrame: number, fps: number, opts?: RhythmOptions): { at: number[]; text: string }
navDelays(keys: string[], opts?: NavOptions): { keys; gaps; held: boolean[]; dwell: number[]; why; total }
resolve(opts?: RhythmOptions): PresetSettings          // the m, thinking chances and typo rate options resolve to
PRESETS, RANGES, BIGRAMS, TRIGRAMS, COMMON, FAMILIAR, FLAGS
```

| Option | Default | |
|---|---|---|
| `preset` | `'fluent'` | `considered` m 150 (≈4.9 chars/s heard in prose), `fluent` m 105 (≈7.2), `fast` m 88 (≈8.7); each with its thinking chances and typo rate |
| `m` | the preset's | median letter→letter gap, ms; floored at 75 (≈10 chars/s) |
| `cps` | | legacy base rate: `m = 1000 / (cps × 0.95)`; heard slower (`cps: 9` ≈ 6.5 chars/s) |
| `seed` | the text | any string or number |
| `thinking` | 1 | scales composition-pause chances; 0 turns them off |
| `typos` | preset: 1 · 0.6 · 0.3 | typo episodes per 100 characters; 0 turns them off |
| `familiar` | `FAMILIAR` | words typed as a chunk (0.82×), never with a typo |
| `drift` | 0.12 | log-SD of the per-line tempo |
| `correlation` | 0 | AR(1) ρ of the per-key noise (≤ 0.3 recommended) |
| `lead` | max(300, 2.5m) | ms before each line's first key |

`delays` lists every key pressed, typo slips and `'\b'`s included, with `gaps[0]` the lead-in. `times` adds `t`
(ms of each press from the cue), `dwell` (press→release ms; it may outlast the next press) and `shift` (the Shift
press under a capital or shifted symbol, one per run). `frames` puts each key on a frame, the first a lead-in after
`startFrame`. `navDelays` options: `seed`, `preset`/`m`/`cps` (chords at 2.3m), `scan` (~350 ms a step), `hold`
(true) and `holdFrom` (6): a run that long of one arrow is one held press with OS repeats (`repeatDelay` 375 ms,
`repeatRate` 30/s) released ~220 ms past the target, then corrective taps unless `overshoot: false`;
`fromTyping` (the first press waits 600–700 ms), `read` (Escape waits 600–1200 ms). `held[i]` marks an OS repeat:
send it to the screen, play no sound.

## `<KeyClicks>` (`assets/KeyClicks.tsx`, Remotion + `@remotion/media`)

| Prop | Type | Default | |
|---|---|---|---|
| `strokes` | `KeyStroke[]` | required | `frame` in the composition's fps, or `t` |
| `pack` | `string` | required | the pack folder under `public/`, e.g. `'sfx/keys/eg-oreo'` |
| `codes` | `string[]` | all codes exist | the pack's `keys.json` `codes`; enables fallback for missing keys |
| `silent` | `string[]` | none | the pack's `keys.json` `silent`: a silent release is skipped, a silent press plays `fallback` |
| `volume`, `spread`, `hold`, `seed`, `fallback` | | as `PlanOptions` | |

Each click is a `<Sequence from={Math.round(t * fps)}>` holding an `<Audio>`, lasting a third of a second. Starts
are whole frames (33 ms at 30 fps). A fractional `from` is accepted by Remotion 4 but `@remotion/media` renders
audio per whole output frame, from the media time at that frame, so the clip's head before the next frame would
be cut rather than delayed; KeyClicks therefore rounds. For ms-exact clicks render at 60 fps or use
`mix-keys.mjs`.

## `scripts/mix-keys.mjs` (node 22.18+, ffmpeg)

| Flag | | |
|---|---|---|
| `--pack DIR` | required | a cut-pack output folder; codes from its `keys.json`, else its `*-down.wav` files |
| `--strokes FILE` | one of | JSON `KeyStroke[]` or `{ fps, strokes }` |
| `--text "…"` | one of | typed with `typedStrokes`; `\n` `\t` `\b` escapes are understood |
| `--fps N` | | fps for frame strokes when the file has none |
| `--start S`, `--preset P`, `--cps N`, `--seed X` | | `--text`: the cue in seconds (0; the first key lands the rhythm's lead-in later), preset (`fluent`), legacy base rate, seed (`keys`, also the plan's) |
| `--volume`, `--spread`, `--hold MIN,MAX`, `--fallback CODE` | | as `PlanOptions` (`--hold` only for strokes without their own `hold`) |
| `--out FILE` | `keys.wav` | WAV, 48 kHz mono, PCM 16-bit; time 0 is the strokes' zero |
| `--video IN --mux OUT` | | OUT = IN's video (copied) + its audio mixed with the keys (`amix normalize=0`), or the keys alone, AAC |
| `--dry-run` | | print the ffmpeg commands, run nothing |
| `--help` | | usage |

Each click is placed from its stroke's `t` (or `frame / fps`) to the sample. One ffmpeg input per distinct clip,
`asplit` per use, `adelay=<samples>S` and `volume=<gain>` per click,
`amix=normalize=0`. Exit codes: **0** done, **1** ffmpeg failed, **2** usage error (flags, unreadable strokes, a
stroke with no time, old node), **3** a pack, clip or video file is missing.

## `scripts/cut-pack.mjs` (node 18+, ffmpeg)

```
cut-pack.mjs --list
cut-pack.mjs PACK [PACK …] [--out DIR]
cut-pack.mjs --dir FOLDER NAME [--out DIR] [--licence SPDX] [--publishable]
```
`--out` defaults to `public/sfx/keys`. Exit codes: **0** done, **1** a fetch or ffmpeg failed, **2** usage error
(unknown pack or flag, `--publishable` without `--dir` and `--licence`, a one-file-per-key pack).

Output in `<out>/<NAME>/`: `<Code>-down.wav` and `<Code>-up.wav` per key (mono 48 kHz, 16-bit; a press-only key
gets a 10 ms silent release) and `keys.json`. Every clip is measured as it is cut. A clip that peaks under -60 dBFS
goes in `silent` and a warning is printed (a pack can time a key onto an empty stretch of its audio: matcha's
`ArrowDown-up.wav` was an empty 10 ms clip). The silent release made for a press-only key is listed without a
warning. A clip shorter than 15 ms that is not silent goes in `short`, with a warning: listen to it.
`planClicks` reads `silent`. It **skips a silent release**, so that stroke plays its press only, and it does not
borrow the fallback key's release, which would be another key's sound. A code whose press is silent counts as
missing and plays the fallback key for both edges.

```ts
type KeysJson = {
  pack: string;                 // folder name
  name: string;                 // the pack's display name
  author: string | null;
  source: string;               // pinned Mechvibes URL, the pack's source_url, or 'local'
  licence: string;              // 'MIT' for bundled packs; --licence, config.json's, or 'unknown'
  publishable: boolean;         // true for bundled MIT packs; --dir packs only with --licence and --publishable
  codes: string[];              // every code with clips
  keys: { code: string; release: boolean }[];   // release: a recorded release (not silence)
  silent: string[];             // clips found silent, '<Code>-down' / '<Code>-up' (press-only keys' releases too)
  short: string[];              // clips under 15 ms that are not silent: check them by ear
};
```
