---
name: check-docs
description: Use at the end of a sprint, or when the user asks to check, review or update the docs. Compares the project's docs with the current code and the pull requests merged since the last check, lists what no longer matches, and opens one pull request that changes only docs, after one confirmation.
---

# Check the docs

Goal: after a sprint, the docs describe the code as it is now, and any clash with a decision goes to the user.

## Hard rules

- Change only doc files: `.claude/CLAUDE.md`, `README.md`, `GLOSSARY.md`, `docs/architecture.md` and `docs/data-model.md`. Never change code, tests, config, workflows, issues or `.claude/pipeline.yml`.
- Never change an ADR in `docs/adr/` or a golden rule in `CLAUDE.md`. When one clashes with the code, do not decide which is right: ask the user, and leave it as it is until they answer.
- Never push to the default branch, never merge, never touch `.env` files or secrets.
- Create nothing until the user confirms the plan, once.
- Read only what you need: the merged pull requests' changed files and the doc sections they touch. Do not read the whole codebase.

## Steps

1. **Since when.** Find the last check: `gh pr list --state all --search "head:docs-check/" --limit 1 --json number,createdAt`. Without one, use the date the last closed milestone was created, or ask the user for a date.
2. **What changed.** List the pull requests merged since then: `gh pr list --state merged --search "merged:>=<date>" --limit 100 --json number,title,files`. Group their changed files by area (routes, data, components, config, scripts).
3. **Compare.** Read each doc, then check only the claims that touch those areas against the code, with `grep` and the few files they name:
   - `docs/architecture.md`: components, flows, folders and technologies.
   - `docs/data-model.md`: tables, fields and relations against the schema or migrations.
   - `README.md`: how to install, run, test and deploy, against the scripts and config.
   - `GLOSSARY.md`: terms the code now names differently, and new domain terms.
   - `CLAUDE.md`: commands and paths it gives.
   - `docs/adr/` and the golden rules in `CLAUDE.md`: decisions the code no longer follows.
4. **Show the plan, short.** One line per mismatch: the doc, what it says, what the code does, and the fix. Then each ADR or golden rule that clashes, as a question: "ADR-0004 says photos are kept 30 days, but the code deletes them after 7. Which is right?" Ask once: "Update these docs?" The user may drop any line first.
5. **Apply.** Branch `docs-check/<YYYY-MM-DD>` from the latest default branch, fix only the confirmed lines, and open the pull request with `gh pr create`, following the repo's rules in `CLAUDE.md` (Overview in Spanish, the list of fixes, no `Closes #<n>`). The user merges it.
6. **Report.** The pull request link, what changed, and the ADR questions still open. When the user answers one: if the ADR is right, offer a bug issue for the code (only on their yes); if the code is right, the decision changed, so write a new ADR that replaces it, in its own pull request.
