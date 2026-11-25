# Privacy: scrub and audit

A take is a recording of a real machine. Before it leaves the machine (into git, a render, a share link) it goes
through `scrub.mjs`, and the audit has to come back clean.

```bash
node "$SKILL_DIR"/scripts/scrub.mjs out/takes/hello              # writes capture.jsonl.gz, then audits it
node "$SKILL_DIR"/scripts/scrub.mjs audit out/takes/hello --lines # audit only; --lines prints every distinct line
```

Ship `capture.jsonl.gz` (into the Remotion project's `public/`), never the raw `capture.jsonl` or `run.json`. Add
`capture.jsonl` and `run.json` to `.gitignore` in any repo that holds takes.

## What the scrub does

In order, over every frame and marker caption (escape sequences are left intact; OSC bodies such as hyperlink URLs
and window titles get the same rules):

1. The take's own `replace` pairs from `scrub.json` (literal strings, or `"/regex/flags"`), first and in order:
   temp paths to `~/app`, an invite secret to a masked form.
2. macOS temp dirs `/var/folders/xx/yyyy/T/…` → `/tmp/…`.
3. Home directories `/Users/<name>`, `/home/<name>` → `~`.
4. Emails → `you@example.com` (except `allow`).
5. `*.local` and `*.ts.net` hosts, and this machine's hostname (full and short) → `hostname` (default `devbox`).
6. The OS username, and every entry of `words`, as a whole word (also inside `-Users-name-` slugs) → `with` (`you`).
7. Row rules: `blankRows` regexes and the Claude Code preset blank rows in place; `dropRows` removes rows and pads
   the bottom. `wait` lines are dropped from the shipped file (they quote the screen and are only for debugging).

## What the audit checks

Every distinct line of every frame and caption (and OSC bodies) against:

- home paths (`/Users/…`, `/home/…`, `/var/folders/…`);
- emails (other than the placeholder and `allow`);
- `*.local` / `*.ts.net` hosts;
- the username, the hostname, each `words` entry;
- model and plan names, only when the `modelPlan` rule is on.

It prints `AUDIT <what>: <session>@<t>: <line>` per hit and exits 1 on any. Fix a hit with a `replace` or `words`
entry and scrub again; never ship a take with hits.

Not covered automatically: names of people, company and repo names, file contents, API keys printed by a program,
the person's own commands in menus. Read the take through once with `--lines` and add `words` for anything that
must not show.

## Hostnames

Two "machines" on one Mac share one hostname. Give the second one a name in `scrub.json` so a screen that shows
"jess is on Tristans-MacBook-Pro" reads as two people: `"replace": [["Tristans-MacBook-Pro", "jess-mbp"]]` (a
`replace` runs before the generic hostname rule, so it wins).

## Secrets on screen

Invite links, one-time codes and tokens are part of what a viewer should see happen, but must not be usable.

- **Blur a fragment, don't rewrite it.** Keep the first few characters and mask the rest with a fixed glyph:
  `"replace": [["/(#[A-Za-z0-9_-]{4})[A-Za-z0-9_-]+/g", "$1••••••••"]]`. The shape stays honest; the secret is
  gone. Rewriting it to a plausible fake makes the video claim something that never happened.
- Or blur it in the composition (a `filter: blur()` box over the row from `findRow`), when the exact length matters
  to the layout.
- Expire the secret anyway: revoke the invite, rotate the token, after recording.

## Before publishing

- `scrub.mjs audit` exits 0 on every take in the video.
- Stills at each beat read clean at full resolution (zoomed shots show more than you expect).
- `capture.jsonl` and `run.json` are not committed; only `capture.jsonl.gz`.
