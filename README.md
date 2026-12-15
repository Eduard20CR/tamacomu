# Tamacomu

## Vision

### Problem

Learning AI engineering from articles and toy examples leaves gaps: calling an LLM safely, giving it a personality, memory, tools, other agents to talk to, and keeping it in check, cheap and observable. Tamacomu is a game built to learn those things by doing them.

### Who it is for

One User who logs in and cares for their own Gummies. Users never meet each other.

### What it does

Tamacomu is a 2D web world. A User has up to 6 Gummies (the limit is configurable) that live together in a Park. Each Gummy is born with a name, a Personality, a look and a random Quirk. Each one has Needs (hunger, cleanliness, fun), Health, its own Memories and an Affinity for the User and for every other Gummy. The User talks with them, feeds them, cleans them and plays with them. Later, Gummies will choose their own Actions and talk and fight with each other. A Gummy can die from neglect or at the hands of another; its body stays in the Park until the User buries it. Time only passes while the User has the game open.

### Success

The project works if each AI engineering concept below is built into the game and understood:

1. Calling an LLM from a server, with the API key never in the browser.
2. Prompts: each Gummy's Personality lives in its prompt.
3. Structured output: the LLM answers in validated JSON.
4. Short-term memory: each Gummy's conversation, with summaries when it gets too long.
5. Embeddings and RAG with pgvector: a Gummy pulls up only the Memories that matter.
6. An agent with tools: a Gummy chooses its own Actions.
7. Multiple agents: Gummies talk to each other and react based on their Personalities.
8. Evals: tests that check each Gummy stays in character, remembers correctly and returns valid JSON.
9. Guardrails: limits on what Gummies can say and do.
10. Costs and tokens: what each conversation costs, kept in check.
11. Observability: every LLM call logged with its prompt, answer, time and cost.

Not in scope for now: queues, Redis, cron, Users meeting each other. Maybe later: Twitch.

## How to run it locally

### The database

You need Docker and the [Liquibase CLI](https://docs.liquibase.com/start/install/home.html). Only Postgres runs in Docker; Liquibase, the API and the web run on your machine.

1. Copy the template and set your own password:

   ```sh
   cp .env.example .env
   ```

   `.env.example` explains every variable. `.env` is ignored by git.

2. Start Postgres with pgvector. Its data is kept in the `db-data` volume:

   ```sh
   docker compose up -d
   ```

3. Apply the changelog with the standard Liquibase command. It reads its settings (`LIQUIBASE_COMMAND_*`) from the environment, so load `.env` first:

   ```sh
   set -a; . ./.env; set +a
   liquibase update
   ```

4. Check that pgvector is enabled:

   ```sh
   docker compose exec db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT extversion FROM pg_extension WHERE extname = 'vector'"
   ```

Every schema change is a new changeset in `db/changelog/changesets/`, included in order by `db/changelog/db.changelog-master.yaml` ([ADR-0005](docs/adr/0005-liquibase-owns-the-database-schema.md)).

To stop the database, run `docker compose down`. Add `-v` to also delete its data.

## How to test it

Not set up yet.

## How it is deployed

Not set up yet. The app will run on AWS, with its database on Neon.

## Documentation

- [Glossary](GLOSSARY.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Decisions (ADR)](docs/adr/)
