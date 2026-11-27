# Recording Claude Code

`scripts/claude-code.mjs` is a thin layer over the Take API for stories that run `claude` in a pane. Observed on
Claude Code 2.1.332 (2026-11-25); the screen changes between versions, so check the regexes against a fresh take when a wait
times out (the error prints the pane).

- [Start it](#start-it): config, trust, ready, pane size
- [Typing into it](#typing-into-it): slash commands, menus, pastes, permission prompts, cards
- [Waiting on it](#waiting-on-it): busy, spinners, model turns
- [Leaving it](#leaving-it)
- [The preset scrub](#the-preset-scrub)

## Start it

A story gets the module as `helpers.cc` from `take.mjs run` (no import path to resolve):

```js
export const config = {
  record: false,                                   // don't film the start-up
  sessions: { main: { size: '144x36', cwd, cmd: ['claude'] } },   // wide enough for the full plan
};
export default async (take, { cc }) => {
  const { ready, slash, quit } = cc;
  await ready(take, 'main');                       // trust dialog answered, prompt up
  await take.record();
  await take.waitPaint('main');
  take.mark('ready');
  await slash(take, 'main', '/help');
  await take.waitFor('main', /Esc to close/);
  await take.waitPaint('main', { quiet: 1.5 });
  take.mark('help');
  await take.keys('main', 'Escape');
  await take.waitPaint('main');
  await quit(take, 'main');
};
```

- **Plain `claude`.** The pane runs the person's own `claude` with their normal config, plugins and settings. Never
  pass `--model` from a story (the person's choice stands) and never write their settings files from a story.
- **cwd.** Use a fresh `mktemp -d` project, never a real repo: the banner prints the cwd and Claude may read files.
  The terminal title (OSC) and the banner path go through scrub; a `/var/folders/…/T/x` path becomes `/tmp/x`.
- **Trust.** `ready()` answers "Do you trust the files in this folder?" by moving the caret onto *Yes, I trust this
  folder* and pressing Enter. It answers nothing else: any other first-run dialog makes the wait time out with the
  screen in the error, for a person to deal with once.
- **Ready.** The prompt caret `❯` plus a footer hint (`? for shortcuts`, `shift+tab`, `… mode on`), and no
  `esc to interrupt`.
- **Pane size.** Size the pane for the widest state the story reaches, then crop in the composition. Claude Code
  2.1.332 shows a full plan only at 144 columns or more; below that it says the full plan isn't shown here, and
  PageDown does nothing. A take at 144×36 can still be cropped to a narrow window for 9:16.

## Typing into it

- `slash(take, name, '/help')` types with the rhythm model, waits 350 ms for the `/` menu, presses Enter, and
  presses Enter again if the menu took the first one as "accept the completion" (the command still on the input
  line).
- **`@` and `/` menus** list the person's own files, commands, skills, agents and MCP servers. If that should not
  show, set `claudeCode.menus: true` in scrub.json (rows blanked in place), or type fast past them.
- **Multi-line text** has to be pasted (`take.paste`): a typed `\n` submits.
- **Type what might be shown typed.** A pasted line can never be shown as typed later: the `/` and `@` menu states
  it would pass through were never captured, and rebuilding them would show a screen Claude Code never drew. If a
  line might be shown typed, type it in the take. Type the command and paste only its argument (a URL, a key): it
  costs nothing.
- **Prompts that feed a parser.** When the model's output is read by code (a plan's part headings, a list a hook
  parses), quote the exact form in the prompt, e.g. `Parts: "## Store (owner: sam)" and "## Route (owner: alex)"`.
  Loose wording gets loose output, and the take is spent.
- **Escape** waits 400 ms after the key, so it is never read as the start of an escape sequence.
- **Permission prompts appear in takes.** Any turn that edits a file or runs a command can ask ("Do you want to
  proceed?", "Do you want to make this edit to …?"), and a session can fall back to asking mid-take. They are the
  person's decision: a story never answers allow. Design stories that need no permission (read-only slash
  commands, `/help`, `/context`) where you can, and decline the rest:
  - `decline(take, name, why)` moves the caret onto *No*, opens the reason field with Tab, types `why` and sends it,
    so Claude carries on with the reason; with no `why` it presses Escape. It marks `declined-<name>`.
  - `waitThrough(take, name, re, { why, timeout })` waits for `re` and declines every prompt on the way. Match
    prompts broadly (`ASKS`, `/Do you want to [^\n?]*\?/`): a regex for "proceed" alone misses the edit prompt and
    stalls the take.
- **Cards.** `caretTo(take, name, re)` moves a card's `❯` onto the last row matching `re` with arrow keys, and throws
  with the screen if no row matches. Anchor `re` to the option's number and words (`/^\s*❯?\s*2\.\s*Yes, and/`):
  a loose `Yes` can match the wrong row.
- **Focus.** A focused button or chip is drawn in inverse video. Read it from the ANSI, not the text:
  `take.tmux('capture-pane', '-e', '-p', '-t', 'main:')` and look for `\x1b[7m` before the label.

## Waiting on it

- `BUSY` (`esc to interrupt`) is on screen while a turn runs: `take.waitIdle('main', 2, { busy: BUSY })`.
- Spinner glyphs (`✻ ✶ ✳ ✢ · ✽`) and elapsed counters (`12s`) change while nothing else does; `waitPaint` and
  `waitIdle` ignore them.
- A model turn costs tokens and takes unpredictable time: mark the turn's start and end, and cut or speed the middle
  in the edit (`model: true`). Slash commands, hooks and menus cost nothing.

## Leaving it

`quit(take, name)` types `/exit`, and presses Ctrl-C twice if the pane is still alive five seconds later.
`remain-on-exit` keeps the final screen in the capture.

## The preset scrub

`scrub.mjs` applies a Claude Code preset by default (`"preset": "claude-code"`), each rule switchable in
`scrub.json` under `claudeCode`:

| Rule | Default | What it does |
|---|---|---|
| `tips` | on | Blanks the rotating `Tip: …` rows |
| `login` | on | Blanks "Your login expires…", "run /login" |
| `updateNag` | on | Blanks "Update available! Run: …" |
| `suggestion` | on | Clears the dim prompt suggestion after an empty `❯`: it reads as if the person typed it |
| `menus` | off | Blanks `/` and `@` completion rows (commands, skills, agents, files, other sessions) |
| `modelPlan` | off | Removes the banner's model and plan (`Opus 5.5 · Claude Max`) and audits for model names |

Rows are blanked in place, so the layout keeps its shape. The model/plan rule is off because a banner showing the
real model and plan is usually fine; turn it on for a video that must not show either.
