# Changelog

## 2.1.0 (2026-11-27)

Documentation and metadata only. No API changes: the assets, CLIs, flags and `keys.json` schema are as in 2.0.0.

- The description puts its triggers first and adds a negative trigger (not for UI click or notification sounds,
  music, or model-output streaming effects); `plugin.json`'s description matches it.
- `SKILL.md` frontmatter adds `license: MIT` and a `compatibility` line (Node.js 18+ and ffmpeg for `cut-pack.mjs`,
  Node.js 22.18+ for `mix-keys.mjs` and the tests, `@remotion/media` for the Remotion adapter), plus a
  `Last reviewed: 2026-11-27` comment.
- `## Notes` is now `## Gotchas`, one trap per bullet with its reason, and covers silent clips.
- The opening paragraph is shorter; the typing-speed table is unchanged.
- The skill directory is described as the directory `SKILL.md` was loaded from (`${CLAUDE_PLUGIN_ROOT}` in a Claude
  Code plugin).
- `references/api.md` has a Contents list.

## 2.0.0

A clean API break: keyboard-sounds is now a framework-free utility with Remotion as one of two adapters. No
compatibility shims.

### Migration from remotion-keyboard-sounds 1.x

- **Renamed** `remotion-keyboard-sounds` → `keyboard-sounds`. Uninstall the old plugin and reinstall:
  `/plugin install keyboard-sounds@tatimblin-skills`.
- **Re-copy the assets.** `KeyClicks.tsx` now needs `plan.ts` and `keycodes.ts` beside it:
  `cp "$SKILL_DIR"/assets/{KeyClicks.tsx,plan.ts,keycodes.ts,typing.ts,rhythm.ts} src/components/`.
- **`<KeyClicks at text>` → `<KeyClicks strokes>`.** Props are now
  `{ strokes: KeyStroke[]; pack; codes?; volume?; spread?; hold?; seed?; fallback? }`.
  ```tsx
  // 1.x
  <KeyClicks at={typingFrames(TEXT, 90, fps, r)} text={TEXT} pack="sfx/keys/eg-oreo" />
  // 2.0
  <KeyClicks strokes={typedStrokes(TEXT, 90, fps, r)} pack="sfx/keys/eg-oreo" />
  ```
  For an `at`/`text` pair from `frames()` (typos), map it:
  `at.map((frame, i) => ({ frame, code: codeForChar([...text][i]) ?? 'Unidentified' }))`.
- **`keyCode(ch)` → `codeForChar(ch)`** in `keycodes.ts`. It returns `null` instead of `'KeyJ'` for a character no
  key types; the fallback is now `planClicks`/`KeyClicks`' `fallback` option. The arrow and named-key glyphs
  (`↑ ⎋ ⇱ ⌦ …`) are gone: give such keys as `KeyStroke` codes (`ArrowUp`, `Escape`, `Home`, `Delete`).
- **`typingFrames`'s `wordPause` and `returnPause`** (ignored since 1.1) are removed.
- **Levels and holds** now come from the skill's own seeded PRNG, not Remotion's `random`, so a 2.0 render's
  per-key levels differ slightly from a 1.x render with the same seed.

### The typing model (`rhythm.ts`), rebuilt on measured typing

`rhythm.ts` is refitted to the 136M-keystrokes study (Dhakal et al., CHI 2018) and a re-analysis of 363 of its
typists. Picture and sound timings from 1.x and earlier 2.0 drafts change for every seed. Breaking:

- **Speed is a preset, not a rate.** `preset: 'considered' | 'fluent' | 'fast'` sets m, the median letter→letter
  gap (150, 105 or 88 ms; heard at ≈4.9, 7.2 and 8.7 chars/s in prose), with its thinking and typo settings; `m`
  sets it directly, never below 75 ms. `fluent` is the default, so the default pace is ≈10% slower than the old
  `cps: 10`. `cps` is kept as a shim for a *base* rate, `m = 1000 / (cps × 0.95)`, and is heard slower than before
  (`cps: 9` ≈ 6.5 chars/s, was ≈7.7). `jitter` is removed.
- **The gap model.** An ex-Gaussian (μ 0.59m, σ 0.17m, τ 0.55m) with a 55 ms floor replaces the uniform ±35%
  jitter. Multiplicative context factors, each ±10%, replace `word`, `burst`, `hard` and `stumble`: hand alternation,
  same finger, letter repeats, common and rare bigrams, familiar words, rare tokens (hashes, digits, unknown flags,
  unfamiliar path segments), known flags, letter→space, word starts (after punctuation too), capitals and camelCase,
  digit and symbol class boundaries versus runs, shifted or not. Each line drifts in tempo (`drift`, 0.12);
  `correlation` adds an AR(1) (off by default). `last` (slowing over a line's last keys) is removed. `RANGES` holds
  the new constants; `BIGRAMS`, `TRIGRAMS` and `FAMILIAR` are longer, and `COMMON` and `FLAGS` are new.
- **The first key keeps its lead-in.** `frames()`, `typingFrames()` and `typedStrokes()` place the first key
  max(300 ms, 2.5m) after `startFrame` (`lead` overrides; `lead: 0` restores the old behaviour). `mix-keys.mjs
  --start` is now the cue, not the first key.
- **Thinking pauses** sit only at word starts: lognormal, median 700 ms (σ 0.5, ≤ 2.5 s), at clause starts and
  rarely before a content word; `thinkMid` is gone. Enter waits ~350 ms, ~700 ms after a long or consequential line
  (`rm`, `push`, `--force`), with a rare 1.2–1.6 s pause in `considered`.
- **Typos are episodes and on by default in `delays()`/`frames()`:** `typos` is now a rate per 100 characters (the
  preset's: 1, 0.6, 0.3), not a chance per letter. Never inside a familiar word or flag; a substitution (rows above
  and below included), a cross-hand transposition, an omission or a doubled letter; noticed 0–4 keys later but
  never past the word; ~3.2m to notice, Backspaces at ~145 ms, the retyped key at 1.65m, post-error slowing.
  `keys` still lists every key pressed, slips and `'\b'`s included. `typing.ts` still never types a slip.
- **Releases follow the measured dwell.** `planClicks`' default hold is the dwell model (letters ~100 ms,
  Backspace ~75, Enter ~115, × exp(0.25·N), 45–250 ms) instead of a uniform 60–100 ms; a stroke's own `hold` wins,
  then `opts.hold`.
- **`typingFrames`/`typedStrokes`' `rhythm`** takes a preset name too (any other string is still the seed).
  `typedStrokes` strokes carry `t` (seconds, to the ms) and `hold` besides `frame`.

### Added

- `KeyStroke` gains an optional `hold` (press-to-release ms), in both copies of the contract.
- `rhythm.ts`: `times()` (ms per key from the cue, per-key dwell, Shift presses), `navDelays()` (arrow taps,
  scanning, held arrows with OS repeat, overshoot and corrective taps, Enter and Escape pauses, chords; `held` marks
  the silent repeats), `resolve()` and `PRESETS`.
- `typing.ts`: `navStrokes()`, one stroke per real press for TUI navigation.
- `plan.ts`: `dwellFor()` and `DWELL`.
- `mix-keys.mjs --preset`; it places every clip from the strokes' `t`, to the sample.
- `cut-pack.mjs` checks every clip it cuts. A clip under -60 dBFS is listed in `keys.json` `silent`
  (`'<Code>-down'`/`'<Code>-up'`) with a warning: matcha's `ArrowDown-up.wav` was an empty 10 ms clip. A press-only
  key's made-up release is listed too, without a warning. A clip under 15 ms that is not silent goes in `short`,
  with a warning. Clips are written as 16-bit PCM.
- `planClicks` reads the pack's `silent` (`PackCodes` may now be a whole `keys.json`). It skips a silent release,
  so that stroke plays its press only. The fallback key's release was not used instead, because it would be
  another key's sound. A code whose press is silent plays the fallback key. `KeyClicks` gains a `silent` prop, and
  `mix-keys.mjs` reads `silent` from `keys.json`.
- `rhythm.ts`'s header names the repo's `scripts/sync-vendored.mjs`, which rewrites both terminal-replay copies.
- Docs: presets and heard rates, why `KeyClicks` is frame-quantised (a fractional `from` drops the clip's attack in
  `@remotion/media`) and when to render at 60 fps or use `mix-keys.mjs`.

### Added (earlier in 2.0)

- `KeyStroke`, the W3C `KeyboardEvent.code` stroke contract, in `assets/keycodes.ts`.
- `assets/plan.ts`: `planClicks()`, the pure core both adapters render; strokes may be in seconds (`t`) or frames.
- `spread` option: per-press loudness variance (default 0.2, the 1.x behaviour).
- `typedStrokes()` in `typing.ts`.
- `scripts/mix-keys.mjs`: key sounds for any video, with ffmpeg (`--strokes` or `--text`, `--video`/`--mux`,
  `--dry-run`).
- `cut-pack.mjs`: `keys.json` gains `codes`, `licence` and `publishable`; `--licence`, `--publishable`, `--help`
  and documented exit codes.
- `references/api.md`.
