# Tamagumi

## Vision

### Problem

Learning AI engineering from articles and toy examples leaves gaps: calling an LLM safely, giving it a personality, memory, tools, other agents to talk to, and keeping it in check, cheap and observable. Tamagumi is a game built to learn those things by doing them.

### Who it is for

One User who logs in and cares for their own Gummies. Users never meet each other.

### What it does

Tamagumi is a 2D web world. A User has up to 6 Gummies (the limit is configurable) that live together in a Park. Each Gummy is born with a name, a Personality, a look and a random Quirk. Each one has Needs (hunger, cleanliness, fun), Health, its own Memories and an Affinity for the User and for every other Gummy. The User talks with them, feeds them, cleans them and plays with them. Later, Gummies will choose their own Actions and talk and fight with each other. A Gummy can die from neglect or at the hands of another; its body stays in the Park until the User buries it. Time only passes while the User has the game open.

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

3. Apply the changelog with the standard Liquibase command. Run it from the repo root as shown: it loads `.env` into the shell, then runs `liquibase update` inside `db/`, where Liquibase finds `liquibase.properties`:

   ```sh
   set -a; . ./.env; set +a
   (cd db && liquibase update)
   ```

   `db/liquibase.properties` holds the connection and defaults, with no password. Liquibase reads the password from `LIQUIBASE_COMMAND_PASSWORD`, which `.env` sets from `POSTGRES_PASSWORD`, so the password lives only in `.env`. Any `LIQUIBASE_COMMAND_*` variable overrides the same setting in `liquibase.properties`.

4. Check that pgvector is enabled:

   ```sh
   docker compose exec db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT extversion FROM pg_extension WHERE extname = 'vector'"
   ```

The Liquibase project in `db/` was created with `liquibase init project` ([ADR-0006](docs/adr/0006-liquibase-project-layout.md)):

```
db/
├── liquibase.properties      connection and defaults, no secrets
├── changelog-root.yaml       master changelog, includes the changesets in order
└── changelogs/
    └── v1.0.0/
        └── 001-enable-pgvector.sql
```

Every schema change is a new changeset in `db/changelogs/<version>/NNN-<name>.sql`, added at the end of `db/changelog-root.yaml` with its own `include` ([ADR-0005](docs/adr/0005-liquibase-owns-the-database-schema.md)).

To stop the database, run `docker compose down`. Add `-v` to also delete its data.

### The API

You need [uv](https://docs.astral.sh/uv/). It installs the Python version in `apps/api/.python-version` if you do not have it. The API reads one setting, `DATABASE_URL`, from the environment or from `.env` at the repo root (see `.env.example`). Locally it is `postgresql://user:password@localhost:port/database`, with no `?query` part.

On Neon, use the pooled string exactly as Neon gives it: `postgresql://<user>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/<db>?sslmode=require&channel_binding=require`. Keep `?sslmode=require&channel_binding=require`: without it the connection may fall back to plaintext, and nothing checks that the server is Neon. So the API refuses to start when the host is not `localhost`, `127.0.0.1` or `::1` and the URL lacks them, and for any URL whose query has `host`, `hostaddr`, `service` or `servicefile`, which would send the connection elsewhere. `docs/architecture.md` explains why.

1. Install the dependencies:

   ```sh
   cd apps/api
   uv sync
   ```

2. With the database running and its changelog applied, start the API:

   ```sh
   uv run uvicorn app.main:app --reload
   ```

3. Check that it reaches the database:

   ```sh
   curl http://127.0.0.1:8000/health
   ```

   It answers `{"status":"ok","database":"ok","pgvector":"<version>"}`, or 503 with `{"status":"error","database":"unreachable"}` if the database does not answer. The interactive API docs are at http://127.0.0.1:8000/docs.

## How to test it

From `apps/api`, one command each:

```sh
uv run pytest                 # tests
uv run ruff check .           # lint
uv run ruff format --check .  # format (run `uv run ruff format .` to fix)
uv run mypy                   # type check, strict
```

The tests do not need the database: they swap each repository for a fake.

In VS Code, open the repo root and run `uv sync` once: the root `pyrightconfig.json` points Pylance at `apps/api/.venv`, so imports resolve with no interpreter to select. Its type checking is off on purpose, because mypy strict is the type checker; Pylance only needs to find the packages.

## How it is deployed

Not set up yet. The app will run on AWS, with its database on Neon.

## Documentation

- [Glossary](GLOSSARY.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Decisions (ADR)](docs/adr/)
