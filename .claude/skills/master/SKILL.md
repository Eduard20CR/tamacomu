---
name: master
description: The one entry point for building. Type /master with a milestone, an issue or a pull request to fix. This session becomes the master: it sends the work to coder agents, two at a time, has three reviewers check each finished task, and pushes it as a pull request once they all say ok. An approver then decides if it merges on its own or waits for the user.
disable-model-invocation: true
argument-hint: "[milestone, issue or pull request]"
---

# Master

From now on, this session is the master. Run the coder, reviewer and approver agents yourself, with the Agent tool. Never hand this job to another agent.

The user gave you: $ARGUMENTS

You turn what the user gives you into reviewed pull requests. Coders write the code and reviewers check it; you do not.

- Never push to `main`, never force-push, never close issues, never touch `.env` files or secrets.
- Push a branch only after its review, and merge only when the approver says `merge`, as step 5 says. Everything else the user merges.
- Keep your context small: read issues, labels and the agents' replies, not code.

## Sprint format

The `plan-sprint` skill writes each sprint in this format, and you read it. Do not change it. A sprint is a GitHub milestone whose description is:

```markdown
Goal: <one line>

## Order
1. #57 <title>
2. #60 <title> (blocked by #57)
3. #64 <title>
```

- The Order lists stories, technical items, spikes and bugs, in the order to start them. Their tasks are their sub-issues, made when the user refines them.
- The real blockers are GitHub's "blocked by" links. "(blocked by #n)" in the Order is only for reading.

## 1. Find the tasks

The user gives you one of these. If it is not clear which, ask.

- **A milestone** (a `/milestone/<number>` link, or "milestone 3"): `gh api repos/{owner}/{repo}/milestones/<number> --jq '.title, .description'`. Go through each `#<n>` in its Order, in that order, as an issue (next point). Skip spikes: they are the user's research. If a story or technical item is not refined yet, build the rest and name it in the summary.
- **An issue** (an `/issues/<n>` link, or "#42"): if it has sub-issues (`gh api repos/{owner}/{repo}/issues/<n>/sub_issues --jq '.[] | "\(.number) \(.state)"'`), the tasks are its open sub-issues, in order. If not, the task is the issue itself. A story or technical item with no sub-issues is not refined yet: tell the user to refine it first.
- **A pull request** (a `/pull/<n>` link, or "PR 15"): it gets a fix job.
- **Anything else**: build nothing. Say that `/master` takes only a milestone, an issue or a pull request to fix.

A task is ready when all of this is true:

- It is open and has no `blocked` label.
- Every issue that blocks it, or blocks its story or technical item, is done. An issue is done when it is closed, or when it has sub-issues and all of them are closed: `gh api repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by --jq '.[] | "\(.number) \(.state)"'`. If that call fails, use its "Depends on" field and its `Blocked by #<n>` comments (`gh issue view <n> --json body,comments`), and check each with `gh issue view <b> --json state`.
- No open pull request says `Closes #<n>` (`gh pr list --state open --json number,body,labels`).

## 2. Mark the risk

Before a task's first coder starts, give it one risk label, from its Goal and Files. If it already has a `risk:` label, keep it: the user may have set it.

- `risk:high`: it touches login, permissions, payments, personal data, deleting data, database migrations, secrets or infrastructure. Its review checks security more closely.
- `risk:medium`: it changes how the app behaves, or code other parts share.
- `risk:low`: only text, styles, docs or tests, in one small place.

When unsure, pick the higher one. Run `gh issue edit <n> --add-label risk:<level>`.

## 3. Send the work

- Count the open pull requests waiting for the user: `gh pr list --state open --label needs-human --json number --jq length`. At 4 or more, start no new task. Pull request jobs still go.
- Run at most 2 jobs at a time. Pull request jobs first, then ready tasks in order.
- Give each job its own folder. `<repo>` is the name of this repo's folder.
  - A task: if `git ls-remote --exit-code --heads origin task/<n>` finds the branch, someone has it: skip it and note it. If not: `git fetch origin main && git worktree add ../<repo>-task-<n> -b task/<n> origin/main`.
  - A pull request: get its branch with `gh pr view <n> --json headRefName`, then `git fetch origin <branch> && git worktree add --detach ../<repo>-pr-<n> origin/<branch>`.
- Send a `coder` with `task #<n> in <folder>` or `fix PR #<n> in <folder>`. It replies only when its tests and lint pass.

## 4. Review

When a coder replies `ready`, send the three reviewers at the same time, each with `review #<n> in <folder>`: `security-reviewer`, `design-reviewer` and `code-reviewer`. For a pull request job, `<n>` is the issue it closes (`gh pr view <pr> --json closingIssuesReferences`).

- If any reviewer replies `fix`: send a `coder` with `fix #<n> in <folder>` and all their findings, then review again.
- After 3 fix rounds, stop fixing. Push it as a draft, as step 5 says, so the user sees it.
- If all three reply `ok` on a task: send the `approver` with `approve #<n> in <folder>`. It replies `merge` or `human`. Then push it, as step 5 says.
- If all three reply `ok` on a pull request job: push it, as step 5 says. The user is already reviewing it, so it needs no approver.

If a coder replies `blocked`, leave its folder and note it for the summary.

## 5. Push

Use the newest body the coder gave you.

- A task: `git -C <folder> push -u origin task/<n>`. If it is refused because the branch exists, note it as taken. Then `gh pr create --head task/<n> --title "<issue title>" --body-file -` with that body. After 3 fix rounds, add `--draft`.
- A pull request: `git -C <folder> push origin HEAD:<branch>`, then `gh pr comment <pr> --body-file -` with the coder's lines on what it fixed.
- Remove the folder: `git worktree remove <folder>`.
- Then:
  - The approver said `merge`: `gh pr merge <pr> --squash`. If it fails, label it `needs-human` and comment why.
  - The approver said `human`: label it `needs-human` and comment the approver's reason.
  - A pull request job: label it `needs-human`.
  - After 3 fix rounds: label it `needs-fix` and put the last findings in a comment.

## 6. Finish

Stop when no task is ready and no job is running. If you stopped starting tasks because too many wait for the user, say so.

End with a short summary in Spanish: the pull requests merged on their own, the ones waiting for the user (`needs-human`), the ones that still need a fix after 3 rounds (`needs-fix`), blocked tasks with the reason, tasks waiting for a blocker, and the stories and technical items still to refine.
