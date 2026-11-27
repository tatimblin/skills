# Changelog

## 2.0.0

A clean API break: no shims. The skill now has a documented public surface (`assets/index.ts`,
[references/api.md](references/api.md)) and imports nothing from other skills.

### Breaking

- **`keystrokes()` returns `{ strokes, dropped, warnings }`.** `strokes` is `KeyStroke[]`
  (`{ frame, code, key }`), where `code` is a W3C `KeyboardEvent.code` (`KeyA`, `Enter`, `Backspace`, `ArrowUp`,
  `Delete`…) or `'Unidentified'`. The `at`, `text` and `keys` fields, the `fallback` option and `KEY_CHAR` (the
  glyph table: `↑`, `⎋`…) are gone.
- **`take.mark('start')` and `take.mark('end')` throw.** These names are reserved: the edit reads them as the take's
  ends. Rename the beat, usually to `'ready'`, and update the edit anchors that named it.
- **Wait timeouts over 600 throw.** This covers `timeout`, `quiet` and `quietSec`. They were always seconds, and a
  value like `30000` was a slip.
- **`at.mjs` reads anchors exactly as `edl.ts` does.** `start` and `end` now work, and an offset needs a unit:
  `sent+800` is now `sent+800ms`.
- **Key sounds:** `remotion-keyboard-sounds` is now `keyboard-sounds`, and `KeyClicks` takes `strokes`.

- **The typing model is rebuilt** (vendored from keyboard-sounds; see its CHANGELOG for the whole model).
  `take.type()`'s rhythm options are now `preset` (`considered`, `fluent` default, `fast`), `m`, `seed`,
  `thinking`, `typos`, `familiar`, `drift`, `correlation` and `lead`; `cps` is a shim for a base rate and `jitter`
  is gone. Typo episodes are **on by default** at the preset's rate (0.6 per 100 characters for `fluent`) and send
  real slips and Backspaces; pass `typos: 0` for a clean take. `typos` is a rate per 100 characters, not a chance
  per letter. Gaps never fall under 55 ms, and the first key waits max(300 ms, 2.5m).
- **`frames()`** places the first key a lead-in after `startFrame` (`lead: 0` for the old behaviour).
- **Editing guidance:** a typed stretch may be sped up uniformly under `<SpeedBadge anySpeed>`; don't record it
  faster than `fast`.

### Migration

```diff
- const { at, text } = keystrokes(take, 'main', ed, fps);
- <KeyClicks at={at} text={text} pack="sfx/keys/topre-purple-hybrid-pbt" />
+ const { strokes } = keystrokes(take, 'main', ed, fps);
+ <KeyClicks strokes={strokes} pack="sfx/keys/topre-purple-hybrid-pbt" />
```

```diff
- take.mark('start');
+ take.mark('ready');
- { id: 'ask', from: 'start', to: 'sent' }    // if 'start' meant your marker
+ { id: 'ask', from: 'ready-0.6s', to: 'sent' }
```

- Re-copy `assets/` into the project (`src/replay/`) and import from `./replay` (the barrel), not from the
  individual files.
- Replace hand-rolled `rowAt` / `followRow` helpers with the exported ones. Note the new signature:
  `followRow(take, session, t, match, { from, ease })`. It returns null until something matches.
- Reinstall key sounds as `keyboard-sounds@tatimblin-skills`.

### Added

- `assets/index.ts`: the public surface.
- `codeForKey()` and `TMUX_CODE`.
- `rowAt()` and `followRow()` in `edl.ts`.
- `take.keys()` accepts `IC` and `F1`–`F12`.
- `--help` with usage and exit codes on every script, and a preview CLI on `rhythm.mjs`.
- `references/api.md`, with the capture.jsonl schema moved there from `take.mjs`'s header.
- "Cut in on action" in `references/editing.md`.
- `take.nav(name, ...keys, opts?)`: named keys timed by the rhythm model's `navDelays()`: taps, scanning, a held
  arrow for long runs (one press, OS repeat, overshoot, corrective taps), verify and dismiss pauses. Key lines may
  carry `hold` (ms) and `repeat: true`; `keystrokes()` skips repeats and passes `hold` on (scaled by the segment's
  speed). `KeyStroke` gains an optional `hold`.
- `rhythm.mjs` exports `times`, `navDelays`, `resolve`, `PRESETS`, `COMMON` and `FLAGS`; its CLI takes `--preset`,
  `--m`, `--times` and `--nav`.
- `assets/rhythm.ts` and `scripts/rhythm.mjs` carry a "Vendored from keyboard-sounds" header. Both are written
  by the repo's `scripts/sync-vendored.mjs` from `keyboard-sounds/assets/rhythm.ts`: the `.ts` as a copy, and the
  `.mjs` with its types stripped, between its own header and its CLI block, which the generator keeps. The repo's
  `scripts/check-vendored.mjs` fails when either one differs from what the generator would write. Edit
  `rhythm.ts` in keyboard-sounds, never the copies.
