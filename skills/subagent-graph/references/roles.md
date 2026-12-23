# Agent briefs

Agents start with no memory of the conversation. Every brief carries the paths, the scope, the
gates, the reply format and the things the agent must not do.

## Implementer

```
Implement PR <n> of <plan path> exactly as that plan specifies. Read the plan in full,
including "Owner decisions", then <design doc>, AGENTS.md / CLAUDE.md.

Work ONLY in the worktree <path> (branch <branch>, based on <base>, dependencies installed).
Make local commits only. Do NOT push, open a PR or deploy. Never touch <owner's checkout>.
<If stacked:> The PR below this one may be squash-merged while you work. If it is, rebase at
the end with `git rebase --onto origin/<default> origin/<previous-branch>`.

Scope: <the plan section, restated in a few lines>

Gates, all required: <the list, each with its pass condition and how it's measured>.
Use your own ports: <PW_PORT=… etc.>. Build baselines in a separate worktree off
origin/<default>, and remove them when you're done.

Then spawn two reviewer subagents, one for simplicity and one for correctness, on your diff.
Apply the valid findings, then re-run every gate.

End each commit message with the attribution line the session gives. If a gate can't pass
without visible loss or a loosened check, stop and report the options instead.

Reply with: the commits, net lines, each gate's result (with numbers and baselines), the
reviewer findings and what you did with each, any deviations from the plan, and screenshot
paths.
```

## Reviewers (the implementer spawns these)

- **Simplicity:** is the schema wider than what this PR emits? Is anything left unused? Is
  there a duplicate copy of logic that already exists? Did lines go down, and if not, why not?
  Rank findings by value, and name the ones not worth doing.
- **Correctness:** look for real bugs, with a reproduction for each. Check edge cases
  (empty, one, the maximum, a gap, a boundary), compatibility with old clients and stored data,
  deploy-order skew, and whether every place that keys off a renamed thing was updated. Rank
  each finding blocking, medium or nit.

Both reviewers are read-only and reply with findings, not fixes.

## Finisher, for when an implementer stops partway

```
Finish PR <n>. A previous agent implemented it in <worktree> (branch <branch>, local commits
only) but stopped before <what's left>. Its report says: <the facts: what's done, gate status,
open regressions>. Do, in order: <rebase if needed>, <investigate any open regression>,
<review, using the forwarded reviewer findings if they arrived>, <re-run every gate>,
<remove baselines>. Reply with: <the same format as the implementer>.
```

## Following up with the same agent

Use `SendMessage` to the agent's id; it keeps its context. Use it to:
- send a fix back ("draw every booking the model reads, then re-run these gates");
- forward a reviewer report that arrived after the agent stopped;
- report a CI failure on its branch ("make this spec deterministic; don't loosen it; run it 20×
  under CPU load").

You may allow an agent to push to its own PR branch for a CI fix. It never merges.
