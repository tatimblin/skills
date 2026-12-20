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

- 3 to 6 realistic tasks the steering is for. For a reference split, include tasks that need the
  moved material and tasks that don't. For a trigger change, should-trigger prompts and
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

## Measuring

- Static: `aptitude profile` on each checkout, by heading.
- Measured: one profile per task and version, then merge so both versions share a scale:
  `aptitude profile <checkout> --sessions '<arm>/<task>-*.jsonl' --label variant=<arm> --label
  task=<task> --pprof <arm>-<task>.pb.gz`, then `go tool pprof -proto main-<task>.pb.gz
  pr-<task>.pb.gz > <task>.pb.gz`. (`--pprof-split test` only works on ledger runs; with
  `--sessions` it writes a single `test-none` file. The ledger lands in `tests/<arm>/.aptitude/`.)
  Report average steering tokens per session per task.
- **Check the counts against the logs.** Reads done through Bash (`cat $R/x.md`, a `for` loop
  over `references/*.md`) have been undercounted before. Compare with a ground-truth scan: a
  file counts as read when its text appears in a tool result. If they disagree, fix or report it
  and don't publish a graph built on the wrong count.
- Whole-session tokens usually vary more between runs than the steering saving. Don't claim
  them unless the difference clearly exceeds the spread.

## Flame graphs

- Use pprof's diff mode, one graph per task: `go tool pprof -http=:<port>
  -diff_base=main-<task>.pb.gz pr-<task>.pb.gz`, open `/ui/flamegraph`, screenshot at
  deviceScaleFactor 2. Both arms need the same session count, or add `-normalize`. Side-by-side
  graphs (`-tagroot=variant` on a merged profile) are harder to compare; use them only when the
  sizes after the change matter more than the change.
- pprof colors are profiler colors, the opposite of a code diff: green = fewer tokens than main,
  red = more, gray = unchanged. Width is main and the branch combined (the base is added with
  negated values, so the total reads near 200%); color shows the change, and a box is colored
  only over the share that changed (the rest stays gray). Say this in every
  caption, e.g. "Green: fewer tokens than main. Red: more. Gray: unchanged. Width is main and
  this PR combined; color shows the change."
- Name files for what they show (`skill-tokens-diff-full-loop.png`).
- One graph per point you make: typically one task where the saving shows and one where the
  reference is read.
