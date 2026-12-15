# CLAUDE.md — Tamacomu

A 2D web game where a User cares for and talks with their Gummies, built to learn AI engineering.

## Read first

- `docs/` and `GLOSSARY.md` are the source of truth. Before any work, read the parts that apply.
- Use the words in `GLOSSARY.md` in code, issues, pull requests and docs. If a word is missing or means something else, ask the user. Do not change the glossary on your own.
- Use the `mattpocock-skills` plugin's skills as they are. `docs/agents/issue-tracker.md` says where the issues live. This project does not use the `ready-for-agent` label or the `codebase-design` skill: ignore them.

## Language

Everything in the repo is in English: code, docs, commits and pull requests. The one exception is the pull request's Overview, in Spanish.

## How work is organized

- An epic groups stories and technical items. Each story or technical item is split into tasks. A task is one pull request.
- A sprint is a GitHub milestone. The backlog is every issue with no milestone.
- Only tasks are coded. Stories and technical items are not built directly.
- Each issue has one `type:*` label. Stories and technical items also have a `size:*` and a `priority:*` label. If a label does not exist yet, create it.
  - Size: `S` is 1 or 2 pull requests. `M` is 3 to 5. `L` is more, and is split before it enters a sprint.
  - Priority: `high`, the app is useless without it. `medium`, important, but the app works without it. `low`, nice to have.

## Who does what

- **The user** writes and approves the specs, plans sprints with `plan-sprint`, and merges what comes to them.
- **`/master`** takes a milestone, an issue or a pull request, and sends coders. When the three reviewers say ok, it pushes the work and opens the pull request, and merges it if the `approver` says it is safe. Only it sets the `needs-fix` and `needs-human` labels.
- **The `coder` agent** builds one task, or fixes it. It finishes only when the tests and the lint pass.
- **The `security-reviewer`, `design-reviewer` and `code-reviewer` agents** check each finished task before it is pushed. They only read.
- **The `approver` agent** decides, after the three reviewers, if a task merges on its own or waits for the user. High risk, login, permissions, payments, users' personal data and changes over 300 lines always wait for the user.

## Rules

- Never push to `main`. Only the user merges, except what the master merges when the `approver` says `merge`.
- One task, one branch, one pull request. The branch is `task/<n>`.
- Do not start a task while an issue that blocks it is still open.
- Create issues, or change docs, requirements or ADRs, only when the user asks. New issues use the forms in `.github/ISSUE_TEMPLATE/`.
- Only the `plan-sprint` skill creates milestones or moves issues in or out of a sprint, and only after the user confirms.
- While coding a task, do not write specs, ADRs or issues. If the change alters what `docs/architecture.md` or `docs/data-model.md` say, update them in the same pull request.
- Never change an ADR. A changed decision is a new ADR.
- If a task needs a decision the docs do not cover, or the docs look wrong, do not decide. Comment on the issue, add the `blocked` label and stop.

## Pull requests

The body has, in this order:

1. An Overview in Spanish: 3 to 5 short lines on what changes and what the user should check.
2. What changed and why.
3. A `## Verification` section with the evidence from the `verify` skill.
4. `Closes #<n>`.

The reviewers check the work against that issue's acceptance criteria. Do all of them, and nothing the issue does not ask for.

Before pushing, run the project's checks that apply (lint, typecheck, tests, build).

## Refining a story or technical item

When the user asks (for example, "refine #12"):

1. Use the `grilling` skill. Ask the user questions until nothing is unclear.
2. Write the acceptance criteria and what is out of scope in the issue.
3. Create its tasks as sub-issues, with the task form. One pull request each. Agree with the user the seams to test in each one: the places where tests check what the code does from outside (the `tdd` skill explains them). Set each task's "Depends on" as a GitHub blocked-by link.
4. If it comes out size `L`, propose splitting it.

## Building a task with the user

The `coder` agent builds tasks on its own. When the user types `/implement #n` (only the user can start it):

1. Create the branch `task/<n>`.
2. Follow the `implement` skill. Its `tdd` skill uses the task's seams, or asks the user if it has none.
3. Commit each failing test on its own, before the code that makes it pass.
4. Run the checks and the `verify` skill.
5. Open the pull request as in "Pull requests".

## Definition of Done

- Every acceptance criterion met.
- Tests pass in CI.
- Golden rules respected.
- Verified with the `verify` skill, with the evidence in the pull request.
- Passed the review, then merged by the user, or by the master when the approver says it is safe.

## Bugs

- In this sprint's work: fix it inside that story.
- In production, not urgent: a bug issue in the backlog.
- Critical: a hotfix enters this sprint, and something of the same size leaves it.

## Golden rules

The user's decisions that always apply (for example, how long a photo is kept). Each one is an ADR in `docs/adr/`, with one line here that links it. When the user sets a new one, write its ADR and its line in the same pull request.

- The world runs only while the User has the game open: no catch-up, no cron, Turns started by the browser ([ADR-0001](../docs/adr/0001-world-runs-only-while-user-is-present.md))
- The LLM decides, the code executes: damage, Health, Death, Needs and Affinity changes are applied by code ([ADR-0002](../docs/adr/0002-llm-decides-code-executes.md))
- Only Liquibase changesets change the database schema; the API never migrates ([ADR-0005](../docs/adr/0005-liquibase-owns-the-database-schema.md))

## Code

- Build only what is needed now. No layers or abstractions "just in case".
- Never skip, disable or delete a test, and never silence a lint or type check, to get green. Fix the cause.
- Never put secrets in the code or the repo, and never touch `.env` files.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for Eduard20CR/tamacomu and are handled with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
