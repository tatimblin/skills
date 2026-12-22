# Gates

Every number needs a baseline next to it, measured the same way on `origin/<default>`.

## Choosing gates by what the PR claims

| The PR claims | Gate |
|---|---|
| "No visible change" | A pixel diff of every fixture or page at desktop and phone width against a baseline worktree, `maxDiffPixels: 0`, `threshold: 0`. First prove the gate can fail: make a deliberately wrong change and see it caught. |
| "The model / API / clients see the same thing" | sha256 of tool definitions, prompts or schemas, pinned in a test. For a flagged feature, a snapshot that proves flag-off is byte-identical to before. |
| "Behaviour holds" | The eval or golden set, run on a baseline worktree and on the branch, with the same model and the same date. |
| "It's better" | The metric that defines better, measured on both sides: pick rate, LCP, time to first result, restate rate. |
| "It fits the budget" | The measured delta, for example gzip bytes. Report it even when the result is under budget. |
| Always | The repo's full test suite, typecheck, lint and build, plus two reviewers. |

## Noise or regression?

Model evals are noisy. When a case differs between baseline and branch:

1. Rerun it 3× on each side.
2. If it still differs, **compare the inputs byte for byte.** Capture the exact request
   (system, messages, tools, replayed history) for that case on both sides.
   - If the inputs are identical, the gap is sampling noise. Run 20+ alternating runs per side
     and report the rates with a significance test.
   - If they differ, find the difference. That is the real cause, even when the change "can't
     reach" that path.
3. If the failure means something real is missing (for example, no block holds the figure the
   question asks for), fix the cause. Don't widen what the case accepts unless the new answer is
   truly better *and* the reply proves it. One way is a check that the reply states the figure.

Flaky specs in CI: make them deterministic. Hold the stream until the test has observed the
state, or record a frame log, then assert the sequence. Prove the fix with `--repeat-each=20`
under CPU load. Never add a retry or a longer timeout to hide a race.

## Amending a gate

A gate can be wrong. For example, a growing bundle can be expected while old and new code
coexist. Amend it only by writing in the plan:
- the new condition;
- why;
- when the original condition comes back ("the last PR of the migration must end at or below
  the baseline").

Tell the owner in the next status line.

## Checks outside the repo

Before treating a failing external check as a gate (a preview deploy, a third-party bot), see
whether the repo configures it at all. A failure that has no config in the repo, no error
message and a 4-second run time is infrastructure. Say so, and don't let it block a merge.
