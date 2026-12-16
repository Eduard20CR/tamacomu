# CLAUDE.md — Tamagumi

A 2D web game where a User cares for and talks with their Gummies, built to learn AI engineering.

## Read first

- `docs/` and `GLOSSARY.md` are the source of truth. Before any work, read the parts that apply.
- Use the words in `GLOSSARY.md` in code, issues, pull requests and docs. If a word is missing or means something else, ask the user. Do not change the glossary on your own.
- Use the `mattpocock-skills` plugin's skills as they are. `docs/agents/issue-tracker.md` says where the issues live.

## Language

Everything in the repo is in English: code, docs, commits and pull requests. The one exception is the pull request's Overview, in Spanish.

## How work is organized

- An epic groups stories and technical items. Each story or technical item is split into tasks. A task is one pull request.
- A sprint is a GitHub milestone. The backlog is every issue with no milestone.
- Only tasks are coded. Stories and technical items are not built directly.
- Each issue has one `type:*` label. Stories and technical items also have a `size:*` and a `priority:*` label.
  - Size: `S` is 1 or 2 pull requests. `M` is 3 to 5. `L` is more, and is split before it enters a sprint.
  - Priority: `high`, the app is useless without it. `medium`, important, but the app works without it. `low`, nice to have.

## Rules

- Never push to `main`. Only the user merges, except what the master merges when the `approver` says `merge`.
- One task, one branch, one pull request. The branch is `task/<n>`.
- Do not start a task while an issue that blocks it, or blocks its story or technical item, is not done. An issue is done when it is closed, or when it has sub-issues and all of them are closed.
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

## Golden rules

The user's decisions that always apply. Each one is an ADR in `docs/adr/`, with one line here that links it. When the user sets a new one, write its ADR and its line in the same pull request.

- The world runs only while the User has the game open: no catch-up, no cron, Turns started by the browser ([ADR-0001](../docs/adr/0001-world-runs-only-while-user-is-present.md))
- The LLM decides, the code executes: damage, Health, Death, Needs and Affinity changes are applied by code ([ADR-0002](../docs/adr/0002-llm-decides-code-executes.md))
- Only Liquibase changesets change the database schema; the API never migrates ([ADR-0005](../docs/adr/0005-liquibase-owns-the-database-schema.md))
- Memories say "the User", never the User's name; the prompt gets the current name ([ADR-0011](../docs/adr/0011-memories-refer-to-the-user-by-role.md))

## Code

- Build only what is needed now. No layers or abstractions "just in case".
- Never skip, disable or delete a test, and never silence a lint or type check, to get green. Fix the cause.
- Never put secrets in the code or the repo, and never touch `.env` files.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for Eduard20CR/tamagumi and are handled with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.