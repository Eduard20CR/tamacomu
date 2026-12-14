---
name: clean-branches
description: Use when the user asks to clean up, review or tidy old git branches. Finds unpushed or un-PR'd work, offers pull requests, and deletes branches already merged, after one confirmation.
---

# Clean branches

Goal: after a long work session or a sprint, leave the repo with no stale branches or worktrees and no lost work.

## Hard rules

- Never push to the default branch, never merge, never force-push, never rebase someone's branch.
- Never touch `.env` files or secrets.
- Never delete anything before the user confirms the plan: one confirmation for the whole plan.
- Never touch a branch or worktree with uncommitted changes: report it.
- Only delete remote branches the user created (check the pull request author or the last committer). Leave other people's branches alone.
- Use `git` and `gh` only. Do not open source files.

## Steps

1. **Prepare.** `git fetch --all --prune`. Find the default branch with `gh repo view --json defaultBranchRef -q .defaultBranchRef.name` (fallback: `git symbolic-ref refs/remotes/origin/HEAD`). List the worktrees with `git worktree list` and run `git status --porcelain` in each one.
2. **Classify** every local branch, and every remote branch of the user's, except the default and the current one:
   - **Merged:** in `git branch --merged <default>`, or `gh pr list --head <branch> --state merged` finds a merged pull request (squash merges) with no commits after it. Delete.
   - **Open pull request:** `gh pr list --head <branch> --state open` finds one. Keep it; if it is ahead of its upstream, offer to push.
   - **Pending work:** commits not in the default branch (`git log <default>..<branch>`, and `git cherry` to skip ones already applied) and no pull request. Ask: open a pull request, or delete. A branch with no remote is pending work too.
   - **Closed without merge:** ask: delete, or a new pull request.
   - **Dirty worktree:** report only.
3. **Show** one short table: branch, state, last commit date and proposal (delete, open PR, push or keep), plus a one-line summary of any pending commits.
4. **Ask once:** "Apply this plan?" The user may change any line first.
5. **Apply.**
   - Delete local branches with `git branch -d`; use `-D` only when `gh` found the branch's merged pull request.
   - Delete a remote branch with `git push origin --delete <branch>` only when it is the user's and confirmed merged.
   - Remove the clean worktrees of deleted branches with `git worktree remove <path>`, then `git worktree prune`.
   - Open a pull request with `git push -u origin <branch>` and `gh pr create`, following the repo's rules (`CLAUDE.md`, its pull request body, `Closes #<n>`). Never merge.
   - Push with `git push`, never `--force`.
6. **Report:** what was deleted, the pull requests opened with their links, what was kept and why, and anything that needs the user.
