# Shipping the PR

Only when the person says to ship, after they have read the diff and `PR.md`. Each step below
is public; say what you are about to post.

1. **Re-check the base.** `git fetch origin`; rebase if `main` moved, then rerun the repo's
   checks. Confirm aptitude is not in the diff and `PR.md`, PNGs and eval files are not tracked.
2. **Claim the issue** if the repo's rules ask for it: a one-line comment that you're picking it
   up, and self-assign (it may fail on permissions; the comment is enough).
3. **Fork and push.** `gh repo fork <owner>/<repo> --clone=false --remote=false`, add the fork
   as remote `fork`, `git push -u fork <branch>`.
4. **Host the images** on an orphan branch in the fork, so they never touch the PR's history:
   `git worktree add --orphan -b pr-assets-<topic> <tmp>`, copy the PNGs in (`git add -f` if
   they are ignored), commit, push, remove the worktree. Link them as
   `https://raw.githubusercontent.com/<you>/<repo>/pr-assets-<topic>/<path>.png` and check each
   URL returns 200. Keep the branch until the PR closes.
5. **Open the PR** from `PR.md` (title from its first line, body from the rest with image paths
   swapped for the raw URLs): `gh pr create -R <owner>/<repo> --base main --head
   <you>:<branch> --title ... --body-file ...`. End the body with the attribution line the
   session asks for.
6. **File any tracking issue** the repo's rules ask for (a change another repo needs), linking
   the PR and the branch that holds the other change, then update the PR's text with its link.
7. **Check the gates**: CI, bot reviewers (run the repo's readiness script if it has one), merge
   labels. Report what is green and what is waiting.
8. **Monitoring.** A session can usually only subscribe to its own repos; the person's GitHub
   notifications cover reviews on others'. When a review arrives, draft replies or fixes and
   wait for the go-ahead before posting.

Editing the PR body later: write the new body to a file and `gh pr edit <n> --body-file`, then
read it back with `gh pr view <n> --json body` to confirm it changed.
