---
name: subagent-graph
description: Use when asked to take a sizeable change in a repository from idea to production through a graph of subagents, such as "fan out agents to audit and cut this", "research this design until I'm confident, then plan and build it", or "implement this plan PR by PR and merge when the gates pass". The main session orchestrates. It fans out read-only research, turns the findings into a plan of small PRs, hands each PR to an implementer that works in its own worktree and runs its own reviewers, verifies the evidence itself, then ships, merges and smoke-tests each PR only as far as the owner authorized. Not for a single small edit, a quick question, or work with no repository to ship to.
license: MIT
compatibility: Claude Code with the Agent tool (subagents) and git worktrees. The gh CLI for PRs and CI. Playwright is optional, for screenshots and production smoke tests.
---

<!-- Last reviewed: 2026-12-22 -->

# subagent graph

Run a large change as a graph. The main session is the **orchestrator**. It holds the plan,
the owner's decisions and the merge authority, and it does little of the work itself.
Subagents do the work and report back. The orchestrator checks their evidence, decides, and
ships.

```
research ×N (parallel, read-only) → synthesis → owner decisions
  → plan (one file, PR by PR)
  → for each PR: implementer (own worktree) → its two reviewers → fixes → gates
      → orchestrator verifies → push → CI → merge (if authorized) → deploy → prod smoke
```

## Ground rules

- **The owner decides product questions.** When a finding needs a judgment call (cut a feature,
  change what visitors see, turn a flag on), ask with options and a recommendation. Record each
  answer in the plan file. Never infer approval from an agent's report.
- **Merge authority is explicit.** Open PRs by default. Merge only when the owner said so for
  this plan ("merge on gates"), and record that in the plan. An authorization covers this plan
  only.
- **Never touch the owner's checkout.** Every agent works in its own worktree off
  `origin/<default>`. The owner's clone may hold uncommitted drafts.
- **Keep the orchestrator's context small.** Agents write long findings to files and reply with
  a ten-line summary. Read a file when deciding needs it.
- **Tell the owner what is happening.** Send a one-line status whenever an agent starts or
  finishes, and say plainly when something failed.

## 1. Research: fan out, read-only

Read [references/research.md](references/research.md). Split the question into independent
lenses, typically 3–6. Each lens is one agent, launched in parallel, and writes to
`/tmp/<topic>/<lens>.md`. When confidence matters, use lenses that disagree on purpose: one
that traces fit to the code, one on prior art, a cheap real experiment, an adversarial review
scoring the alternatives, and a prototype you look at.

Synthesize the findings yourself. Lead with where they agree. Call out where they conflict, and
say what evidence would settle it. Then put the owner's decisions to them.

## 2. Plan

Have one agent write the plan file, for example `~/.claude/plans/<topic>.md`. For each PR it
lists the files to change, the gates, the done-criteria, the risks and the order of work. Small
PRs, each shippable alone, each with **no visible change unless that is its point**. Append the
owner's decisions and any gate amendments to the same file as you go.

## 3. Implement, one PR at a time

Read [references/roles.md](references/roles.md) for the implementer, reviewer and finisher
briefs. Each PR gets:

1. **A worktree and branch** off `origin/<default>`. Stack it on the previous PR's branch if
   that one hasn't merged yet. After a squash merge, rebase the next branch with
   `git rebase --onto origin/<default> origin/<previous-branch>`.
2. **An implementer agent** given the plan section, the gates and "local commits only: no push,
   no PR, no deploy". Give each agent its own dev-server ports, so parallel agents don't reuse
   each other's servers.
3. **Two reviewer subagents**, spawned by the implementer: one for simplicity, one for
   correctness. Apply the valid findings, then re-run every gate.

Independent PRs can run in parallel. Dependent ones run in sequence.

## 4. Gates: the evidence each PR must bring

Read [references/gates.md](references/gates.md). Pick the gates that fit the repo. The ones that
paid off most:

- **No visible change:** a pixel diff against a baseline built from `origin/<default>`, with
  0 px allowed. Prove the gate can fail by breaking something on purpose.
- **Nothing an agent or API client sees changes unexpectedly:** hash the tool definitions,
  prompts and schemas, and pin the hashes in a test.
- **Behaviour:** an eval or golden set run on a baseline worktree and on the branch. Repeat any
  case that differs.
- **Budgets** (bundle size, latency): a measured delta against the baseline, never a guess.
- **The repo's own suite**, run in full, not only the specs the change touched.

**Never loosen a gate to pass it.** Fix the cause. If a gate turns out to be wrong, amend it
explicitly in the plan, tell the owner, and set the condition that ends the exception (for
example, "PR 3 must bring the bundle back under the baseline").

## 5. Verify before shipping

Don't merge on an agent's say-so. For each report:

- Open its screenshots and look at them.
- Check that every number has a baseline next to it.
- Judge each regression yourself; [references/gates.md](references/gates.md) covers telling
  noise from a real regression.
- If the report flags a risk it accepted (a reply that won't match its card, a deploy-order
  window), decide whether to fix it now. Send it back to the same agent with `SendMessage`.

If an agent stops partway (its context ran out, or it hit an error), spawn a **finisher** with
the branch, what is done and what is left. Forward any reviewer reports that arrive late to the
finisher, so it doesn't run the same review again.

## 6. Release

Read [references/release.md](references/release.md). Push the branch, then open the PR with
the evidence in its body. Wait for CI in a background command. If authorized, squash-merge,
wait for the deploy, and smoke-test production in a real browser. Revert on failure. Then remove
the worktree and branch, update the plan and memory, and report to the owner in a few lines:
what shipped, the key numbers, what is left.
