---
name: verify
description: Use before opening or updating a pull request, to prove the change works by running it, and to write the evidence in the pull request. A green build alone is not proof.
---

# Verify a change

Goal: show, with real output, that the change does what its task asks. The pull request shows this evidence.

## Rules

- Write only what you ran and saw. Never claim a check you did not run.
- Never skip, disable or delete a test, and never silence a lint or type check, to get green. If a check fails, fix the cause, or stop as `blocked`.
- If the project has no tests or checks to run, do not pretend: say so in the evidence.

## Steps

1. **Run the checks** in "This project" below (or the README's "How to test it"). All must pass.
2. **Use the change the way a person would**, as "This project" says: call the endpoint, open the page, run the command, load the scene. Check the behavior each acceptance criterion asks for.
3. **Write the evidence** in the pull request body, under `## Verification`: each command you ran, its result (trimmed to the lines that matter), and what you checked by hand, one line per acceptance criterion.

## This project

Fill this in once per repo (ask Claude to do it from the README and the code). Until it is filled in, use the README's "How to test it".

- **Checks:** {for example `npm test && npm run lint && npm run build`}
- **Start it:** {for example `npm run dev`, then open http://localhost:3000}
- **Use a feature:** {for example `curl` the endpoint, drive the page with a browser, run the CLI, or run the game headless with `godot --headless --script tests/run.gd`}
- **Stop it:** {for example Ctrl+C, or `docker compose down`}
