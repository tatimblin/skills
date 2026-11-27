# Recording a take

`scripts/take.mjs` drives real programs in a private tmux server and writes everything that happened to one
`capture.jsonl`. A *story* is a small ESM file that says what to start and what to type.

- [A story](#a-story): config, the default export, and the helpers `run` passes it
- [The Take API](#the-take-api): every call
- [The file](#the-file): what `capture.jsonl` holds
- [tmux hygiene](#tmux-hygiene): the private server, size, environment
- [The rhythm model](#the-rhythm-model): the typing presets
- [Navigating a TUI](#navigating-a-tui): `take.nav` timing
- [Waiting well](#waiting-well)

## A story

```js
// stories/hello.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-'));   // a neutral project dir, never your real one
export const config = {
  sessions: { sh: { size: '80x12', cwd, env: { PS1: '$ ', BASH_SILENCE_DEPRECATION_WARNING: '1' },
                    cmd: ['bash', '--noprofile', '--norc'] } },
  cleanup: () => fs.rmSync(cwd, { recursive: true, force: true }),
};
export default async (take) => {
  await take.waitFor('sh', /\$ $/m);
  take.mark('ready');                                     // 'start' and 'end' are reserved for the edit
  await take.type('sh', 'echo hello world\n');          // '\n' presses Enter
  await take.waitFor('sh', /^hello world$/m);
  take.mark('echoed', 'echo prints its words');
  await take.sleep(800);                                  // a beat of stillness to cut on
};
```

```bash
node "$SKILL_DIR"/scripts/take.mjs run stories/hello.mjs --dir out/takes/hello   # --keep leaves tmux up to inspect
```

`run` calls the default export as `(take, helpers)`, and a function `config` as `config(helpers)`. `helpers` is
`{ cc, explore, rhythm, skillDir }`: the `claude-code.mjs` module, `explore.mjs`'s `explore()`, the `rhythm.mjs`
module and the skill's absolute path. Take them from there rather than importing from the skill, so the story
works wherever the skill is installed:

```js
export default async (take, { cc, rhythm }) => {
  await cc.ready(take, 'main');
  console.log(rhythm.delays('git status\n').total);   // ms this line will take to type
};
```

The run prints `take ok: N frames, N keys, N markers, S s` and writes `capture.jsonl` and `run.json` (sizes,
markers, counts, status). A wait that times out aborts the take with the pane's text in the error (`status:
"aborted"`, exit 1); Ctrl-C finalises what was recorded and runs the story's `cleanup` (`"interrupted"`, exit 130). Nothing hangs.

## The Take API

| Call | What it does |
|---|---|
| `Take.start({ dir, socket?, sessions, interval?, record?, envAllow?, term? })` | Starts the server and panes; recording starts too unless `record: false` |
| `take.record()` | Starts the clock and the poller (after setup you don't want on film) |
| `take.type(name, text, rhythm?)` | One `send-keys -l` per key, timed by the rhythm model; each key logged |
| `take.paste(name, text, { bracketed })` | `set-buffer` + `paste-buffer -r -p`: all at once, logged as one `⌘V` |
| `take.keys(name, 'Escape', 'Down', 'C-x', { gap })` | Named keys at an even `gap` (120 ms); Escape always waits 400 ms |
| `take.nav(name, 'Down', 'Down', 'Enter', { seed, scan, … }?)` | Named keys timed like a person navigating ([below](#navigating-a-tui)); a long arrow run is held |
| `take.mark(beat, caption?)` | A marker the edit can cut on; `'start'` and `'end'` are reserved and throw |
| `take.waitFor(name, re, { new, absent, below, timeout })` (timeout in s) | Until the pane matches; `new` counts only matches that were not there when the wait began |
| `take.waitPaint(name, { quiet })` | Until the pane is unchanged for `quiet` s (spinners and timers ignored) |
| `take.waitIdle(name, quietSec, { busy })` | Same, and `busy` (a regex) is off screen |
| `take.waitExit(name)`, `take.text(name)`, `take.dead(name)`, `take.sleep(ms)` | |
| `take.stop()` | Called by `run`; finalises and kills the server |

Every `timeout` (default 30 s, `waitIdle` 120 s), `quiet` and `quietSec` is in **seconds**; a value over 600 throws
(`timeout is in seconds`), since it is almost always milliseconds by mistake. `sleep` and `gap` are ms.

From another process (a hook, a second script): `node take.mjs mark <dir> <beat> [caption]` writes a marker on
the same clock (`<dir>/.active.json` holds it while recording).

## The file

Meta first, then every line sorted by `t` (ms since `record()`). The full line schema is in
[api.md](api.md#capturejsonl).

```
{"t":0,"kind":"meta","version":1,"sessions":{"sh":{"cols":80,"rows":12}},"interval":100,"started":"…"}
{"t":262,"kind":"key","session":"sh","key":"e"}
{"t":304,"kind":"frame","session":"sh","ansi":"$ e\n\n…","cursor":[3,0]}
{"t":2792,"kind":"marker","beat":"echoed","caption":"echo prints its words"}
{"t":2792,"kind":"wait","session":"sh","what":"sh ~ /^hello world$/m","ok":true,"ms":10}
```

A frame is written only when a pane's text or its cursor changed (a typed space changes only the cursor). `cursor`
is absent while the program hides the terminal cursor. Don't assume a program hides it: on Claude Code 2.1.332,
748 of 763 frames of one pane had a cursor. Count the frames that have one before you build on it.

## tmux hygiene

- **Private server.** Every tmux call is `tmux -L <socket> -f /dev/null`: your own sessions and `~/.tmux.conf`
  are never touched. The default socket is `replay-<pid>`; `run` kills it at the end.
- **Exact size.** `window-size manual` + `resize-window` and `status off`: the pane is exactly `size`, whatever
  terminal you run from. Pick the size for the framing (a 9:16 short wants ~64×12 or 80×24, a 16:9 hero 100×30).
- **Clean environment.** Panes run under `env -i` with only `HOME USER LOGNAME SHELL PATH LANG LC_* TMPDIR`, plus
  `TERM=xterm-256color`, `COLORTERM=truecolor` and the session's own `env`. A tmux server started from inside
  another tool inherits its variables (`CLAUDE_CODE_*` from a Claude Code session, say); none reach the pane.
- **The helper client.** tmux may refuse `send-keys` while only read-only clients are attached, so keys go
  through a writable client attached to a tiny `_keys` session (`script -q /dev/null tmux attach`, stdin a pipe
  that never sends a byte). It needs `script(1)`. Verified on macOS; on Linux the recorder is untested (util-linux `script` takes its command differently).
- `remain-on-exit on`, so a program that exits leaves its last screen in the capture.

## The rhythm model

`scripts/rhythm.mjs` (and `assets/rhythm.ts`, the same algorithm) turns text into per-key gaps. Both are vendored
from keyboard-sounds, which owns the model: its SKILL.md and `references/mixing.md` hold the canonical typing-speed
table and every pattern (hands, bigrams, boundaries, tempo). This is what a take needs. It is seeded: the same text
and options always give the same rhythm (the seed defaults to the text). Everything is relative to **m**, the
median gap between two letters, which the preset sets:

| Preset | m | Heard (prose) | Use it for | Thinking, typos |
|---|---|---|---|---|
| `considered` | 150 ms | ≈4.9 chars/s | a prompt being composed | clause pauses 35%, 1 typo per 100 chars |
| `fluent` (default) | 105 ms | ≈7.2 chars/s | a command the person knows | 20%, 0.6 per 100 |
| `fast` | 88 ms | ≈8.7 chars/s | the fastest a take should be typed | 10%, 0.3 per 100 |

m never goes below 75 ms (≈10 chars/s, the edge of human). `cps` is still accepted as a base rate,
`m = 1000 / (cps × 0.95)`; it is not the rate the viewer hears. To make a take faster than `fast`, don't raise the
rate: speed the whole stretch up in the edit, uniformly, under a `SpeedBadge`.

What the recorder sends because of the model:

- **Typos are real keys.** At the preset's rate per 100 characters (`typos: 0` turns them off), never in a familiar
  word or flag, the take types a slip and fixes it with real Backspaces a few keys later, so the screen and the
  logged keys (`BSpace`) agree.
- **Pauses.** Thinking pauses (median 700 ms, capped at 2.5 s) fall at word starts at the preset's chance
  (`thinking: 0` turns them off). Each line's first key waits max(300 ms, 2.5m); Enter waits ~350 ms, ~700 ms after
  a line over 40 characters or a consequential one (`rm`, `push`, `--force` …).
- **Paste** has no rhythm: `take.paste`.

`delays(text, opts)` returns `{ keys, gaps, why, total }`: `why[i]` names the patterns behind each gap, handy when a
take reads wrong. `keys` holds every key really pressed, slips and `'\b'`s included. `times(text, opts)` adds `t`
(ms from the cue), `dwell` (press to release) and `shift`. `frames(text, start, fps, opts)` gives `{ at, text }`
for a synthetic screen's `typed`. For key sounds under synthetic typing, keyboard-sounds' `typedStrokes(text,
startFrame, fps, rhythm)` gives `KeyStroke`s from the same model. `node scripts/rhythm.mjs "git status\n" --preset
fast --times` previews one.

## Navigating a TUI

`take.nav(name, ...keys, opts?)` sends named keys (the `take.keys` names) timed by `navDelays()`:

- **Taps** to a near target: the first press 250–450 ms after the screen settles (600–700 ms with `fromTyping`),
  then ~150 ms apart (110 ms floor), the last tap before a stop 1.3× slower.
- **Scanning** (`scan: true`), reading each item on the way: ~350 ms a step, sometimes a 600–900 ms read.
- **Holding** a run of 6 or more of one arrow (`holdFrom`): one press, the OS repeat (375 ms, then 30/s), released
  ~220 ms after the target row, so it overshoots by about six rows and taps back. `overshoot: false` stops on the
  target (holding to the end of a list); `hold: false` taps every step. The press is logged with its `hold` ms and
  the repeats with `repeat: true`: `keystrokes()` plays one press and one release for the hold.
- **Enter** waits 300–600 ms after the last arrow (a verify glance); **Escape** 250–500 ms (600–1200 with
  `read: true`); a key after Escape still waits at least 400 ms. Chords (`C-c`) come at ~2.3m.

```js
await take.nav('main', ...Array(14).fill('Down'), 'Enter');   // hold Down, overshoot, tap back, then Enter
await take.nav('main', 'Down', 'Down', 'Enter', { seed: 'pick' });
```

## Waiting well

- Wait for what the viewer needs to see, then `waitPaint` so the screen settles before the next beat.
- `waitFor(..., { new: true })` only counts text that appeared after the wait began. Start it *before* the action
  if the action is fast, or wait for something that only the new screen has.
- Mark beats right after the wait that proves them, so markers sit on real moments, not on intentions.
- Leave 0.5–1 s of stillness around each beat: the edit needs handles to cut on.
