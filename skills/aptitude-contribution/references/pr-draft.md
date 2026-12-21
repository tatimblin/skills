# The PR.md draft

Saved untracked in the clone next to its PNGs. Plain, brief, casual prose; no marketing.

**Keep the visible part under ~300 words**: what changed and why (two or three sentences
and at most one small table), one validation paragraph, one results table, one graph with a
one-line caption. Everything else (full check lists, read-rate tables, extra graphs, scope
notes) goes in a `<details><summary>More detail</summary>` block. The shape below lists what
to cover, not how long to make it.

## Shape

Mirror the repo's PR template headings if it has one. Keep every section the template marks as
required for community PRs, filled in with one or two plain sentences each, and its checklists
(skip sections asking for things unrelated to the diff). With no template, copy the headings of the last few merged PRs.
If those don't settle it:

```
Title: <conventional title in the repo's commit style>

Closes #N            (only if an issue asks for this)

## What
What changed and why, in two or three sentences. A table when several things moved:
moved to | from | needed when. Other changes as bullets (tests adjusted, links fixed,
mirrors left alone and why). "The description and versions are unchanged."

## Static size
Tokens by heading, main vs this PR, with the total that loads every time in bold.
Say how tokens are estimated.

## Measured
The sample project in one sentence. Per-task table: task | needs | main | this PR | change.
Flame graph(s) with a one-line italic caption saying what to look at.

## Validation
Lead with the result. What was stubbed and what was real, in one sentence. The outcome
checks as a list. Per-task table: checks passed main / this PR. Reruns, or "the versions
never disagreed". Reference-read table when relevant.

## Notes
Where the saving comes from and where it doesn't (tasks that cost the same or more), and
the test scope (model, client, runs per task, what wasn't run), as plain facts. Optionally
offer a follow-up ("Happy to …").

Measured with [aptitude](https://github.com/tatimblin/aptitude).
```

## Rules

- aptitude is named once, in the last line. No setup instructions, no ledger paths, no scratch
  paths.
- Every number in the draft comes from a run you can point to. Estimates say they're estimates.
- Report losses as plainly as wins (a +2% task stays in the table).
- State limits as scope, not doubt: "Tested with Claude Code on Opus, 5 sessions per task",
  not "this only catches large regressions" or "I'm not claiming". Match how the repo's
  merged PRs word their validation; a Caveats list of self-criticism reads like the author
  doesn't believe in the change.
- AI disclosure checkboxes: tick "human-reviewed" only after the person has read the diff and
  the draft; otherwise tick the AI-only option.
- Captions explain pprof's colors and the corner total once; see proof.md.
- Write it casual and short; a reviewer should get the point from the first screen.
- If the change is not worth sending, write that in the report instead of polishing a draft.
- Cite precedent PRs by number when the fix copies one.

## Example

A good draft from this workflow: a refactor of a 77 KB research-loop skill that moved five
step-specific blocks to `references/`. It had a moved-to/from/needed table, a static by-heading
table (18,873 → 12,312 tokens per invocation), a measured per-task table (−35% to +2%), two flame
graphs, outcome assertions (all 40 runs passing on both versions), a reference-read table, and a
closing section that said the reviewer was stubbed, the debate path was barely exercised and
whole-session savings weren't claimed.
