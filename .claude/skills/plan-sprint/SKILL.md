---
name: plan-sprint
description: Use when the user asks to plan, prepare or create a sprint. Picks GitHub stories and technical items, creates the milestone with the work order in its description, and sets blocked-by links, after one confirmation.
---

# Plan a sprint

Goal: turn a set of GitHub issues into a sprint: one milestone, the issues in it, the order in its description, and the blockers set. Then the user refines each story into tasks, and `/master` builds them.

## Hard rules

- The milestone's description follows the "Sprint format" in `.claude/skills/master/SKILL.md`. Read that section first and follow it exactly: it is the one contract between this skill and `/master`.
- Never close or delete an issue, and never change its title or body. Only add the milestone and the blocker links.
- Never refine an issue, create tasks, or start `/master` or a coder. The user does that.
- Create or change nothing until the user confirms the plan, once.
- Use `gh` only. Do not read source files: issue titles, bodies and labels are enough.

## Steps

1. **Gather.** Ask only what the user has not said: the sprint name or number, a one-line goal, an optional end date, and which issues go in (or "pick for me"). List the open issues: `gh issue list --state open --limit 200 --json number,title,labels,milestone,body`. A sprint holds stories, technical items, spikes and bugs, refined or not. Never an epic, and never a size `L`: say it must be split first. When picking: prefer high priority and issues that unblock others, and skip issues in another open milestone.
2. **Order and blockers.** Read each issue's existing links: `gh api repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by --jq '.[].number'`. Order the issues so blockers come first. If a blocker is open and not in the sprint, say so. Never invent a dependency: an unclear one becomes a question.
3. **Show the plan, short.** The milestone title, goal and end date; the ordered issues, as in the Sprint format; the issues left out, and the open questions. Ask once: "Create this sprint?" The user may reorder or swap issues first.
4. **Apply.**
   - Create the milestone with its description in the Sprint format: `gh api repos/{owner}/{repo}/milestones -f title="<title>" -f description="<description>"`, adding `-f due_on=<YYYY-MM-DDT00:00:00Z>` if there is an end date.
   - Add each listed issue to it: `gh issue edit <n> --milestone "<title>"`.
   - Set each new blocker the user agreed to: `gh api -X POST repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by -F issue_id=<id>`, where `<id>` is the blocker's id from `gh api repos/{owner}/{repo}/issues/<blocker> --jq .id`. If that fails, comment `Blocked by #<blocker>` on the issue instead.
5. **Report.** The milestone link, the order, the blockers set and anything that failed. Next steps: type "refine #n" for each story and technical item in the sprint, then `/master` with the milestone link.
