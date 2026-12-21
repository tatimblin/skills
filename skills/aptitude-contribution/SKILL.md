---
name: aptitude-contribution
description: Use when asked to improve a skill, CLAUDE.md or other agent steering in someone else's repository and back the change with aptitude measurements, given the repo and the skill or file to look at. Vets the target, lets aptitude's evidence pick one fix, makes it locally, proves it with before/after runs and drafts PR.md with flame graphs. Stops before forking, pushing or posting. Not for finding candidate repos, for your own repos, or for fixes with no measurable agent behavior.
license: MIT
compatibility: aptitude (github.com/tatimblin/aptitude) and Claude Code on PATH; gh CLI for read-only GitHub access; Go's pprof (go tool pprof) and Playwright for flame graph screenshots.
---

<!-- Last reviewed: 2026-12-21 -->

# aptitude contribution

Turn aptitude findings into one small pull request a maintainer would want, with numbers that
hold up. The input is a repository and the steering to look at (a skill, several skills, a
CLAUDE.md), and optionally an issue. The output is a local branch with one commit, a `PR.md`
draft and its screenshots, and a short report.

**Never fork, push, comment, open a PR or post anything on GitHub until the person says to
ship.** Read-only `gh` is fine. The person reviews the diff and the draft first.

## 1. Vet the target

Read [references/vetting.md](references/vetting.md) and run every check before cloning. Stop
and report when one fails. A clear "don't send this" is a good outcome; most rejected drafts
failed a check here.

## 2. Measure before choosing a fix

Clone into `~/repos/<repo>-<issue or skill>` and branch off the default branch. Then:

1. `aptitude lint` and `aptitude profile` on the steering: static cost by heading, lint findings.
2. Write 3 to 6 realistic tasks the steering is for, and run a few baseline sessions on `main`.
   Profile them: what is loaded, what is read, what fails or gets denied.
3. Pick **one** finding with strong evidence and a fix the maintainer would likely want. Before
   committing to it, predict per task what the fix changes. If most tasks get worse (a
   reference every task ends up reading), pick another finding or a different fix.

[references/findings.md](references/findings.md) has examples of findings and fixes seen so far.
They are examples, not a menu: follow the evidence.

If nothing is clearly worth a PR, stop and say so with the numbers.

## 3. Make the change

- One finding, one repo, one PR. If the fix needs a matching change in another repo, stop and
  ask.
- Smallest change that fixes it, in the repo's own conventions: copy the shape of a merged
  precedent if there is one, follow CONTRIBUTING / AGENTS.md / CLAUDE.md and commit style.
- Moved text stays word for word. Don't bump versions unless the repo requires it.
- Run the repo's tests, linters and generators; regenerate goldens the way the repo does.
- aptitude must not appear anywhere in the diff (no test files, configs or comments).
- Commit locally only. Keep aptitude tests, fixtures and ledgers outside the clone or hidden via
  `.git/info/exclude`.

## 4. Prove it

Read [references/proof.md](references/proof.md). In short:

- Measure the metric the finding moved (tokens, denials, pass rate, trigger rate, read rate),
  `main` against the branch, same tasks, same model.
- Always add outcome assertions that show the steering still does its job, not just that it
  loads or triggers.
- At least 5 runs per task per version; rerun every task where the versions disagree.
- Check the measurement itself (every reference read counted, assertions not passing for the
  wrong reason) before trusting a graph.
- Flame graph screenshots, both versions on one scale.

## 5. Draft the PR

Read [references/pr-draft.md](references/pr-draft.md). Write `PR.md` and the PNGs in the clone,
untracked. Mirror the repo's PR template. Say plainly what the numbers do and don't prove.

## 6. Ship, only when the person says so

Read [references/shipping.md](references/shipping.md): claim the issue if the repo requires it,
fork, push, host the images, open the PR from `PR.md`, file any tracking issue, and check the
repo's readiness gates.

## 7. Report back

Keep it short: the verdict (send, rework, or drop, and why), diff stat, the key before/after
numbers, outcome results, caveats, and the paths to `PR.md`, the screenshots and the test setup.
