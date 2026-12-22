# Release

## Open the PR

1. `git fetch && git merge-base --is-ancestor origin/<default> HEAD`. If the branch is behind,
   rebase it first.
2. Push: `git push -u origin <branch>`.
3. Open the PR with `gh pr create`. Mirror the repo's PR template if it has one. The body holds
   the evidence:
   - what changed, and what visitors see change, if anything;
   - every gate with its numbers and baseline;
   - the review outcome;
   - known windows and caveats, such as a deploy-order gap or old clients falling back;
   - the attribution line the session gives.

## Wait for CI in the background

Run one background command that polls `gh pr checks` until the test job finishes. Chain merge,
deploy-wait and smoke into that same command only when merging is authorized:

```bash
for i in $(seq 1 50); do s=$(gh pr checks $PR --json name,state -q '[.[]|select(.name=="test")|.state]|first'); \
  [ "$s" = SUCCESS -o "$s" = FAILURE ] && break; sleep 20; done; [ "$s" = SUCCESS ] || exit 1
gh pr merge $PR --squash
# then poll `gh run list --branch <default> --workflow <deploy>` until the merge commit's run completes
```

On a CI failure, read `gh run view <id> --log-failed`. Send the fix to the agent that owns the
branch, or to a finisher. Push the fix to the same branch.

## Smoke-test production

After the deploy succeeds, load the real site in Playwright and do what a visitor does: tap a
suggestion, type a question. Check for no console errors, the expected element counts, and a
screenshot you actually look at. If it fails, revert with `gh pr revert` or a revert commit,
then report.

## Clean up and record

- `git worktree remove --force <path>` and `git branch -D <branch>`.
- If a later agent diffs against a remote branch you deleted, restore it locally with
  `git update-ref refs/remotes/origin/<branch> <sha>` until that agent finishes.
- Update the plan file: done, PR numbers, amendments.
- Update memory with the state a future session needs: what shipped, open follow-ups, and
  standing decisions such as "merge on gates", flags and rollbacks.

## Report to the owner

A few lines: what shipped (with PR links), the numbers that matter against their baselines,
anything visitors will notice, the rollback, and the open follow-ups, none of them blocking.
