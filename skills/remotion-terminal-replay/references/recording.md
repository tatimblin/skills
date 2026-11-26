# Recording a take

`scripts/take.mjs` drives real programs in a private tmux server and writes everything that happened to one
`capture.jsonl`. A *story* is a small ESM file that says what to start and what to type.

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
  take.mark('start');
  await take.type('sh', 'echo hello world\n');          // '\n' presses Enter
  await take.waitFor('sh', /^hello world$/m);
  take.mark('echoed', 'echo prints its words');
  await take.sleep(800);                                  // a beat of stillness to cut on
};
```

```bash
node "$SKILL_DIR"/scripts/take.mjs run stories/hello.mjs --dir out/takes/hello   # --keep leaves tmux up to inspect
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
| `take.keys(name, 'Escape', 'Down', 'C-x', { gap })` | Named keys; Escape always waits 400 ms |
| `take.mark(beat, caption?)` | A marker the edit can cut on |
| `take.waitFor(name, re, { new, absent, below, timeout })` | Until the pane matches; `new` counts only matches that were not there when the wait began |
| `take.waitPaint(name, { quiet })` | Until the pane is unchanged for `quiet` s (spinners and timers ignored) |
| `take.waitIdle(name, quietSec, { busy })` | Same, and `busy` (a regex) is off screen |
| `take.waitExit(name)`, `take.text(name)`, `take.dead(name)`, `take.sleep(ms)` | |
| `take.stop()` | Called by `run`; finalises and kills the server |

From another process (a hook, a second script): `node take.mjs mark <dir> <beat> [caption]` writes a marker on
the same clock (`<dir>/.active.json` holds it while recording).

## The file

Meta first, then every line sorted by `t` (ms since `record()`):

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
  that never sends a byte). It needs `script(1)`, present on macOS and Linux.
- `remain-on-exit on`, so a program that exits leaves its last screen in the capture.

## The rhythm model

`scripts/rhythm.mjs` (and `assets/rhythm.ts`, the same algorithm) turns text into per-key gaps. Seeded: the same
text and options always give the same rhythm (the seed defaults to the text).

| Pattern | Behaviour |
|---|---|
| Base | `1000 / cps` ms (cps 9), ± `jitter` (0.35) |
| After a space | The word-boundary beat, +0.6–1.2 × base: the longest regular gap; +0.8–1.6 × more after `. , ; : ! ?` |
| Bursts | Common bigrams/trigrams (`th er in on an re ing the and` …) and familiar words (`the`, `git`, `/room` …) at 0.5–0.7× |
| Hard keys | +0.3–0.6 × base before shifted characters, digits and symbols; +0.1–0.25 × between letters six or more columns apart |
| Thinking | 0.4–1.2 s, 30% of the time at a clause boundary (after `,`/`;`, before and/to/so/but/then/or), 1% before other letters; `thinking: 0` turns it off |
| Edges | First key 2–3 × base; the last three keys of a line 1.1–1.25×; Enter waits 300–600 ms |
| Typos | `typos: 0.03` (off by default): a neighbour key, 180–350 ms, Backspace, the right key |
| Paste | No rhythm: `take.paste` |

`delays(text, opts)` returns `{ keys, gaps, why, total }`: `why[i]` names the patterns behind each gap, handy when a
take reads wrong. `frames(text, start, fps, opts)` gives `{ at, text }` for synthetic screens and `KeyClicks`.

## Waiting well

- Wait for what the viewer needs to see, then `waitPaint` so the screen settles before the next beat.
- `waitFor(..., { new: true })` only counts text that appeared after the wait began. Start it *before* the action
  if the action is fast, or wait for something that only the new screen has.
- Mark beats right after the wait that proves them, so markers sit on real moments, not on intentions.
- Leave 0.5–1 s of stillness around each beat: the edit needs handles to cut on.
