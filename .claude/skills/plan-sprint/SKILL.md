---
name: plan-sprint
description: Use when the user asks to plan, prepare or create a sprint. Picks GitHub issues, creates the milestone with the work order in its description, and sets blocked-by links, after one confirmation.
---

# Plan a sprint

Goal: turn a set of GitHub issues into a sprint that `/master` can run: one milestone, the issues in it, the order in its description, and the blockers set.

## Hard rules

- The milestone's description follows the "Sprint format" in `.claude/skills/master/SKILL.md`. Read that section first and follow it exactly: it is the one contract between this skill and `/master`.
- Never close or delete an issue, and never change its title or body. Only add the milestone and the blocker links.
- Never start `/master` or a coder. The user starts them.
- Create or change nothing until the user confirms the plan, once.
- Use `gh` only. Do not read source files: issue titles, bodies, labels and sub-issues are enough.

## Steps

1. **Gather.** Ask only what the user has not said: the sprint name or number, a one-line goal, an optional end date, and which issues go in (or "pick for me"). List the open issues: `gh issue list --state open --limit 200 --json number,title,labels,milestone,body`. For each chosen story or technical item, add its tasks: `gh api repos/{owner}/{repo}/issues/<n>/sub_issues --jq '.[] | "\(.number) \(.state) \(.title)"'`. A story with no tasks yet is not refined: say so and leave it out. When picking: prefer high priority, issues that unblock others and issues already split into tasks, and skip issues in another open milestone.
2. **Order and blockers.** Read each task's body (its "Depends on" field) and its existing links: `gh api repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by --jq '.[].number'`. Order the tasks so blockers come first. Never invent a dependency: an unclear one becomes a question.
3. **Show the plan, short.** The milestone title, goal and end date; the ordered tasks, as in the Sprint format; the issues left out, and the open questions. Ask once: "Create this sprint?" The user may reorder or swap issues first.
4. **Apply.**
   - Create the milestone with its description in the Sprint format: `gh api repos/{owner}/{repo}/milestones -f title="<title>" -f description="<description>"`, adding `-f due_on=<YYYY-MM-DDT00:00:00Z>` if there is an end date.
   - Add each listed task, and the stories and technical items they belong to, to it: `gh issue edit <n> --milestone "<title>"`.
   - Set each blocker: `gh api -X POST repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by -F issue_id=<id>`, where `<id>` is the blocker's id from `gh api repos/{owner}/{repo}/issues/<blocker> --jq .id`. If that fails, comment `Blocked by #<blocker>` on the issue instead.
5. **Report.** The milestone link, the order, the blockers set and anything that failed. To start the sprint, the user types `/master` with the milestone link.
