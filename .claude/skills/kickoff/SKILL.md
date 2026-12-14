---
name: kickoff
description: Use when the user asks to kick off, start or set up a new project, after /grill-with-docs: turns what the grill decided into the base docs in one PR and the full Scrum backlog (epics with stories, technical issues and spikes) in GitHub, after one confirmation.
---

# Kick off a project

Goal: take what the user decided with `/grill-with-docs` to a repo that is ready for its first sprint. At the end there are base docs in one pull request and the full backlog in GitHub, ready for `/plan-sprint`.

## Hard rules

- Talk to the user in Spanish. Write everything in the repo and in GitHub in English, except the Overview of a pull request, which is in Spanish.
- Use the glossary's words in every doc and issue.
- Never push to `main`. Docs go on a branch with a pull request.
- Never create tasks. Tasks come out of refining each story, one per pull request.
- Never create a milestone or put an issue in a sprint. Only `/plan-sprint` does that.
- Never use the `ready-for-agent` label or the `codebase-design` skill.
- Don't invent anything the user didn't decide. Mark it as pending.
- Nothing is published to GitHub before the user approves the backlog, once.

## Steps

1. Read the repo's rules
   - Read `.claude/CLAUDE.md`, the forms in `.github/ISSUE_TEMPLATE/` and the existing labels (`gh label list`). Their format wins over this skill's defaults.

2. Read what the grill decided
   - Read `GLOSSARY.md`, every ADR in `docs/adr/`, and what was said earlier in this session.
   - If none of them exist, stop. Tell the user to run `/grill-with-docs` first, then `/kickoff`.
   - Ask only about what is still undecided and the docs or backlog need. Ask in numbered questions, each with a recommended answer.
   - Write each new term to `GLOSSARY.md`. Propose a new ADR only when the decision is hard to reverse, would surprise a newcomer, and had real alternatives. Write it only after the user says yes.

3. Fill the base docs
   - Create the branch `docs/initial-vision`.
   - Fill `README.md`: the vision.
   - Fill `docs/architecture.md`: repo structure, C4 levels 1 and 2, main flows, a table of technologies.
   - Fill `docs/data-model.md`: the agreed entities.
   - Fill the template parts of `.claude/CLAUDE.md`: project name, one-line description, and one golden rule for each ADR that always applies.
   - Mark anything not decided as `Pending`.
   - Open the pull request in the format `.claude/CLAUDE.md` asks for.

4. Propose the full backlog
   - Epics by product area. Include the first playable or usable version, and the deploy.
   - Each epic gets its children:
     - `story`: what the user notices, as "As a…, I want…, so that…". Each story is a vertical slice that can be shown working on its own.
     - `technical`: work the user doesn't see.
     - `spike`: research with a time box.
   - Each child gets `size:S|M|L`, `priority:high|medium|low` and its real blockers. If a child is `L`, propose a split.
   - Each child gets draft acceptance criteria, marked "Draft, to confirm when refining".
   - Say plainly what is out of scope.
   - Show one table per epic: number in the list, type, title, size, priority, blocked by.
   - Ask: Is an epic missing or extra? Are the priorities right? Are the blockers right?

5. Iterate
   - Change the backlog until the user approves it.
   - Ask once: "¿Publico este backlog en GitHub?"

6. Publish with one script
   - Create any missing labels: `gh label create <name>`.
   - Create the epics first, then each child with `gh issue create`, with its `type:*`, `size:*` and `priority:*` labels.
   - Bodies follow the sections of the forms:
     - story: User story / Acceptance criteria / Out of scope
     - technical: Why / Acceptance criteria / Out of scope
     - spike: Question / Time box / Result
     - epic: What it groups
   - GitHub links issues by database id, not by number. Get it with `gh api repos/<owner>/<repo>/issues/<n> --jq .id`.
   - Make each child a sub-issue of its epic: `gh api --method POST repos/<owner>/<repo>/issues/<epic>/sub_issues -F sub_issue_id=<child id>`.
   - Set each blocker as a native dependency: `gh api --method POST repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by -F issue_id=<blocker id>`.
   - If a step fails, stop and report what was created and what was not. Don't create duplicates on a retry: check what exists first.

7. Report
   - The docs pull request link.
   - The numbers of the epics and their children.
   - Which children can start now, with no blockers.
   - Next steps: review and merge the docs pull request, run `/plan-sprint`, then `refine #n` before building each story.
