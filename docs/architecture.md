# Architecture

## What it is and where it is heading

Tamacomu is a 2D web game where a User cares for up to 6 Gummies in a shared Park. Its purpose is to learn AI engineering, so each new epic adds one AI concept (prompts, structured output, memory, RAG, tools, multiple agents, evals, guardrails, cost control, observability) to the game.

The first version: the User logs in, has Gummies born, sees them in the Park, chats with them, and feeds, cleans and plays with them. Turns only lower Needs, and a Gummy can die from neglect. After that: Gummies choose their own Actions with tools, talk and fight with each other, and remember with RAG.

Only the local database exists so far. The rest of this page describes the agreed shape.

## How the repo is organized

```
apps/
  web/              React + Phaser: the Park, the chats and the care buttons
  api/              Python + FastAPI: game rules, Turns and every LLM call
db/                 Liquibase project: the only place the schema changes
infra/              AWS infrastructure as code (Cognito, hosting)
docs/               Architecture, data model and ADRs
docker-compose.yml  Local Postgres with pgvector
```

## Components

### System context (C4 level 1)

```mermaid
C4Context
  Person(user, "User", "Cares for and talks with their Gummies")
  System(app, "Tamacomu", "2D world where Gummies live, talk, remember and act")
  System_Ext(cognito, "AWS Cognito", "Logs the User in")
  System_Ext(llm, "LLM gateway", "Cloud LLMs behind one API (provider to be chosen)")
  System_Ext(neon, "Neon", "Hosted Postgres with pgvector")
  Rel(user, app, "Plays")
  Rel(app, cognito, "Checks who the User is")
  Rel(app, llm, "Asks what a Gummy says and does")
  Rel(app, neon, "Stores the world")
```

### Containers (C4 level 2)

```mermaid
C4Container
  Person(user, "User")
  System_Ext(cognito, "AWS Cognito")
  System_Ext(llm, "LLM gateway")
  System_Boundary(app, "Tamacomu") {
    Container(web, "Web", "React + Phaser", "Draws the Park, runs the Turn timer, sends chats and care")
    Container(api, "API", "Python + FastAPI", "Applies the rules, runs each Turn, calls the LLM")
    ContainerDb(db, "Database", "Postgres + pgvector on Neon", "Users, Gummies, Needs, Affinity, Memories and their embeddings")
  }
  Rel(user, web, "Uses", "HTTPS")
  Rel(web, cognito, "Logs in")
  Rel(web, api, "Calls", "HTTPS/JSON")
  Rel(api, llm, "Calls", "HTTPS")
  Rel(api, db, "Reads and writes")
```

The LLM API key lives only in the API. The browser never talks to the LLM.

### Local database

Locally, `docker-compose.yml` runs only Postgres with pgvector (the `pgvector/pgvector` image), bound to `127.0.0.1`, with its data in a volume. Its user, password and name come from `.env`, whose template is `.env.example`; the API reaches it through `DATABASE_URL`. Liquibase runs on the developer's machine with its CLI, not in Docker. Its project in `db/` was created with `liquibase init project` ([ADR-0006](adr/0006-liquibase-project-layout.md)): `db/liquibase.properties` holds the connection and defaults with no password, which Liquibase reads from `LIQUIBASE_COMMAND_PASSWORD` in `.env`; `db/changelog-root.yaml` includes, in order, the changesets in `db/changelogs/<version>/`. `liquibase update`, run from `db/`, applies them. The first changeset enables the `vector` extension.

## Main flows

### A Gummy is born

1. The User picks a name, a Personality (from the catalogue or at random) and a look.
2. The web sends them to the API.
3. The API refuses if the User already has the maximum number of Gummies, living or not yet buried.
4. The API picks a random Quirk and saves the Gummy with full Needs and Health.
5. The Gummy appears in the Park.

### A Turn

1. While the game is open and not paused, a timer in the web asks the API for a Turn every few minutes ([ADR-0001](adr/0001-world-runs-only-while-user-is-present.md)).
2. The API refuses if the last Turn was less than one Turn interval ago, so two open tabs do not double the pace.
3. The API lowers each living Gummy's Needs.
4. A Gummy whose Needs are neglected dies. Every living Gummy in the Park gets a Memory of it.
5. The web redraws the Park.

Later, in each Turn each Gummy will also choose an Action through the LLM.

### The User chats with a Gummy

1. The User opens a chat with a Gummy. The world pauses.
2. The web sends the message to the API.
3. The API builds the prompt: the Gummy's Personality and Quirk, its recent conversation and its Memories.
4. The LLM answers with validated structured output: what the Gummy says and how its Affinity for the User changes, within a small fixed range ([ADR-0002](adr/0002-llm-decides-code-executes.md)).
5. The API applies the Affinity change and saves the exchange as the Gummy's Memory. Only that Gummy knows what was said.
6. The web shows the answer. Closing the chat resumes the world.

### The User cares for a Gummy

1. The User feeds, cleans or plays with a Gummy.
2. The API raises that Need and the Gummy's Affinity for the User by fixed rules, with no LLM.
3. The API saves the care as a Memory of that Gummy.

### Death, Burial and Release

1. A dead Gummy's body stays in the Park and keeps its place until the User buries it.
2. On Burial or Release, the Gummy leaves the Park for good and frees its place.
3. Every living Gummy sees it and gets a Memory of it.

## Technologies

| Part | Technology | Why | ADR |
|---|---|---|---|
| Frontend | React + Phaser | A 2D world in the browser | |
| Backend | Python + FastAPI + Pydantic | Most AI engineering material is in Python; Pydantic validates structured output | [0003](adr/0003-python-fastapi-backend.md) |
| Database | Postgres + pgvector on Neon | Free, and one database holds both the game and the Memory embeddings | [0004](adr/0004-database-on-neon.md) |
| Migrations | Liquibase | Known and reliable; the only tool that changes the schema | [0005](adr/0005-liquibase-owns-the-database-schema.md), [0006](adr/0006-liquibase-project-layout.md) |
| Login | AWS Cognito | Ready-made login on AWS | |
| LLM | A cheap cloud model through a gateway | Swap models without changing code; provider still to be chosen | |
| Hosting | AWS | Still to be chosen which services | |
