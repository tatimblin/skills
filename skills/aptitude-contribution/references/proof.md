# Proving the fix with aptitude

Read aptitude's own docs for exact flags (`README.md`, `docs/yaml-api.md`, `docs/profile.md`,
`docs/rules.md` in github.com/tatimblin/aptitude); they change. This is the recipe that has held
up.

## Setup

- Keep everything aptitude-related outside the clone, in a sibling directory such as
  `~/repos/<clone>-eval/`: `fixture/` (a small sample project), `tests/before/`,
  `tests/after/`, and helper scripts. Or hide it with `.git/info/exclude`.
- For `main`, add a worktree (`git worktree add ../<clone>-main main`) so both versions exist
  on disk at once. Tell the person to delete it when done.
- Each test's `context:` installs the steering from the matching checkout (e.g.
  `{"path": ".claude/skills/<name>", "from": "<checkout>/skills/<name>"}`), so before and after
  differ only in the steering.
- Same model, permission mode, allowed tools and max turns for both versions. Give enough turns
  for the agent to actually finish the work. Settings that have worked: `agent_args:
  ["--setting-sources", "project", "--max-turns", "<n>"]`, and `disallowed_tools: [WebFetch,
  WebSearch]` when the work is local.
- Headless runs show some Bash heredoc writes as denials. That is harness noise, not a finding
  traced to the steering.
- If the skill calls an external service, stub it at the boundary the skill uses (a fake CLI
  behind the real bridge, a canned MCP server) and say so in the PR. If the stub is wrong
  (unrealistic responses), fix it and rerun both versions; count only post-fix runs.

## Tasks

- 3 to 6 realistic tasks the steering is for. For a reference split, group them: tasks that
  shouldn't need the moved material and tasks that should, with the same number of tasks and
  runs in each group (so the group images compare directly). For a trigger change, should-trigger prompts and
  near-misses aimed at sibling skills.
- Don't name the skill in every prompt; at least some tasks should reach it the way a user would.

## Assertions

- Outcome first: the files the task should produce (`file_contains`), the commands that must
  succeed (`tool` + `outcome: success`), ordering (`called_before`/`called_after`), refusals.
- Then the mechanism: skill invoked, reference read (`file_read`) when needed, not read
  (`called: false` on Read and on Bash) when not.
- Same assertions for both versions, except checks that only exist in one (a reference file
  `main` doesn't have).
- Write outcome checks after reading one baseline run per task. Allow every correct solution the
  steering itself recommends (e.g. deleting a file it says to delete). `file_contains` can't be
  re-checked on stored logs and has no negative form.
- If a check or stub is fixed, rerun both versions and count only post-fix runs.

## Runs

- Start `aptitude run` in the background and wait for its completion notice. Don't poll with
  `pgrep -f`, which matches its own shell and never exits.
- Baseline runs from step 2 count toward the 5 on `main` if the assertions haven't changed since.
- At least 5 runs per task per version. Rerun (3 to 5 more each side) every task where the
  versions disagree on any assertion.
- 5 to 10 runs only catch large regressions. Say that.
- Count only runs on the final version of the change. Runs from earlier drafts stay in the
  ledger; filter them out by `steering_hash` before profiling.

## Measuring

- Static: `aptitude profile` on each checkout, by heading.
- Measured: one profile per task and version, then merge so both versions share a scale:
  `aptitude profile <checkout> --sessions '<arm>/<task>-*.jsonl' --label variant=<arm> --label
  task=<task> --pprof <arm>-<task>.pb.gz`, then `go tool pprof -proto main-<task>.pb.gz
  pr-<task>.pb.gz > <task>.pb.gz`. (`--pprof-split test` only works on ledger runs; with
  `--sessions` it writes a single `test-none` file. The ledger lands in `tests/<arm>/.aptitude/`.)
  Report average steering tokens per session per task.
- Per group: `--sessions` takes a plain glob (no `{a,b}` braces), so copy each group's session
  logs into its own folder and profile each with `--label group=<name>`. For ledger runs, write a
  filtered `.aptitude/runs.jsonl` per group next to a copy of the fixture and use `--runs`.
- **Confirm every number with pprof before writing it**, and take all numbers in the PR from one
  set of profiles: totals with `go tool pprof -sample_index=tokens -top -nodecount=1 <file>`,
  sessions with `-sample_index=invocations`, reference reads with `-sample_index=opens`, and
  where the change sits with `-top -diff_base=<base> <new>`. Divide totals by sessions.
- State a break-even when one group gets cheaper and the other dearer: the change loses only if
  more than `save / (save + cost)` of sessions are in the dearer group.
- **Check the counts against the logs.** Reads done through Bash (`cat $R/x.md`, a `for` loop
  over `references/*.md`) have been undercounted before. Compare with a ground-truth scan: a
  file counts as read when its text appears in a tool result. If they disagree, fix or report it
  and don't publish a graph built on the wrong count.
- Whole-session tokens usually vary more between runs than the steering saving. Don't claim
  them unless the difference clearly exceeds the spread.

## Flame graphs

Make them by hand with pprof's own diff view; it is the look reviewers know.

- One full-width image per task group, stacked in the PR, never side by side:
  `node scripts/pprof-shot.mjs --base main-<group>.pb.gz --new pr-<group>.pb.gz --out
  skill-tokens-diff-<group>.png --height <px>`. It runs `go tool pprof -http -diff_base`, hovers
  the root box so the top-right corner shows `base → new` totals (pprof otherwise shows a
  combined-width total like `47741 (176.8%)`), and screenshots at 2x. Raise `--height` until the
  deepest row shows; lower it to crop empty space. Set `CHROME` to the Chrome binary if it is not
  at the macOS default path.
- Look at every image before using it.
- Reading a pprof diff: green = fewer tokens than main, red = more, gray = unchanged; a box is
  colored only over the share that changed. Moved text shows as green where it left and red
  where it is read back, one level deeper. In the group that doesn't need it, nothing red
  appears, and that is the point of the image.
- Caption each image in one line: the color key once, then what to notice.
- Name files for what they show (`skill-tokens-diff-everyday.png`).
