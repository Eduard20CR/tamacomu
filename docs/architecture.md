# Architecture

## What it is and where it is heading

Tamagumi is a 2D web game where a User cares for up to 6 Gummies in a shared Park. Its purpose is to learn AI engineering, so each new epic adds one AI concept (prompts, structured output, memory, RAG, tools, multiple agents, evals, guardrails, cost control, observability) to the game.

The first version: the User logs in, has Gummies born, sees them in the Park, chats with them, and feeds, cleans and plays with them. Turns only lower Needs, and a Gummy can die from neglect. After that: Gummies choose their own Actions with tools, talk and fight with each other, and remember with RAG.

So far the local database, the API skeleton with its status check, its access token check and `GET /api/me`, which creates the User on first login, the web skeleton with a Home page, log in, sign up and log out with Cognito's Managed Login, an empty Park at `/app` that needs a session and a page with the API status, the Terraform bootstrap of the state bucket and the prod environment with the Cognito User Pool exist. The rest of this page describes the agreed shape.

## How the repo is organized

```
apps/
  web/              React + Phaser: the Park, the chats and the care buttons
  api/              Python + FastAPI: game rules, Turns and every LLM call
db/                 Liquibase project: the only place the schema changes
scripts/            Utility commands for the whole repo, run from the root
infra/              AWS infrastructure as Terraform code: the state bucket's bootstrap, environments/prod/ and modules/
docs/               Architecture, data model and ADRs
docker-compose.yml  Local Postgres with pgvector
```

## Components

### System context (C4 level 1)

```mermaid
C4Context
  Person(user, "User", "Cares for and talks with their Gummies")
  System(app, "Tamagumi", "2D world where Gummies live, talk, remember and act")
  System_Ext(cognito, "AWS Cognito", "Logs the User in")
  System_Ext(llm, "OpenAI API", "A cheap cloud LLM (gpt-6-luna)")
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
  System_Ext(llm, "OpenAI API")
  System_Boundary(app, "Tamagumi") {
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

The LLM API key lives only in the API. The browser never talks to the LLM. The API calls OpenAI directly, with no gateway, through the official `openai` SDK and the Responses API; the key and the model come from `LLM_API_KEY` and `LLM_MODEL` ([ADR-0009](adr/0009-call-openai-directly-without-a-gateway.md)).

### Local database

Locally, `docker-compose.yml` runs only Postgres with pgvector (the `pgvector/pgvector` image), bound to `127.0.0.1`, with its data in a volume. Its user, password and name come from the root `.env`, whose template is `.env.example`; the API reaches it through `DATABASE_URL` in `apps/api/.env`. Liquibase runs on the developer's machine with its CLI, not in Docker. Its project in `db/` was created with `liquibase init project` ([ADR-0006](adr/0006-liquibase-project-layout.md)): `db/liquibase.properties` holds the connection and defaults with no password, which Liquibase reads from `LIQUIBASE_COMMAND_PASSWORD` in `db/.env`; `db/changelog-root.yaml` includes, in order, the changesets in `db/changelogs/<version>/`. `liquibase update`, run from `db/`, applies them.

Each piece has its own local `.env`, ignored by git, with a `.env.example` beside it: the root one for Docker Compose, `apps/api/.env` for the API and `db/.env` for Liquibase. No piece reads another's. In production there is no `.env`: each piece gets its variables from where it runs. The first changeset enables the `vector` extension.

### Web structure

The web in `apps/web` was created with `npm create vite@latest` (the `react-ts` template) and is managed with npm, on Node 24 LTS (`.nvmrc`). It uses React, React Router for pages, TanStack Query for server data and Phaser for the Park. Its code is organized by feature:

```
apps/web/
├── package.json          dependencies and the scripts: dev, build, test, lint, format, typecheck
├── vite.config.ts        the dev proxy to the API and the Vitest settings
├── eslint.config.js      typescript-eslint's type-aware strict rules and the import rules below
├── eslint.config.test.ts proves that lint fails on each import rule
├── .env.example          the template of apps/web/.env: the VITE_COGNITO_* settings
├── test/                 test setup: jest-dom matchers, the MSW server, the fake Phaser and the fake session
└── src/
    ├── main.tsx          the Vite entry: renders App
    ├── vite-env.d.ts     the types of the VITE_* settings
    ├── App.tsx           the providers (Cognito's AuthProvider, TanStack Query) and the router: / (Home), /app (the game's pages), /auth/callback and /status
    ├── api/
    │   └── schema.d.ts   the API's types, generated from its OpenAPI schema; never edited by hand
    ├── core/             what exists once
    │   ├── client.ts     the API client (openapi-fetch, typed by api/schema.d.ts) and HttpError
    │   └── auth.ts       the Cognito settings from .env and the oidc-client-ts settings
    ├── shared/           reusable pieces with no domain (empty for now)
    └── features/         one folder per feature, with pages/, components/, hooks/ and api/ as each needs them
        ├── api-status/
        │   ├── pages/IndexApiStatus.tsx the API status page, at /status
        │   └── api/getStatus.ts, hooks/useStatus.ts, components/ApiStatus.tsx
        ├── auth/
        │   ├── pages/RequireAuth.tsx     the guard: the layout route of /app
        │   ├── pages/AppLayout.tsx       the layout of the pages under /app, with "Log out"
        │   ├── pages/AuthCallbackPage.tsx /auth/callback, where Managed Login returns
        │   ├── api/getMe.ts              GET /api/me with the access token
        │   └── hooks/useEnsureSession.ts, useMe.ts, useSignIn.ts, useSignUp.ts, useSignOut.ts
        ├── home/
        │   └── pages/HomePage.tsx       the public Home page, at /: the game's name, and "Log in" and "Sign up" without a session or a link to the Park with one
        └── park/
            ├── pages/ParkPage.tsx       the Park page, at /app
            ├── components/ParkGame.tsx  mounts the Phaser game in a div and destroys it on unmount
            └── game/                    the Phaser code: the Park scene, with only a background
```

Rules (ESLint checks the import rules of the first two, and `eslint.config.test.ts` proves it):

- `shared/` and `core/` import nothing from the features; only `App.tsx` imports the features' pages, for the router. A feature uses another only through its components or hooks.
- React draws the page around the game; Phaser draws only inside the Park's canvas. Only `game/` imports Phaser.
- The web calls the API only through `client` in `core/client.ts`, and writes no API type by hand: they come from the API's OpenAPI schema ([ADR-0008](adr/0008-openapi-schema-is-the-api-web-contract.md)). After changing the API's models or routes, run `scripts/generate-api-types.sh` from the repo root and commit the new `src/api/schema.d.ts`. It needs no server and no database: `apps/api/scripts/export_openapi.py` prints `app.openapi()`, and `openapi-typescript` turns it into types.
- The web calls the API with paths under `/api` on the page's own origin, and no page path starts with `/api`, so a page and an API path never share a URL. In development Vite's dev proxy sends everything under `/api` to `http://127.0.0.1:8000`, so there is no CORS.
- `/app` is a parent route whose element is the guard `RequireAuth`, which draws its children in an `<Outlet />` only with a session and once `GET /api/me` has answered: every page of the game goes under it as a child of `AppLayout`, with the Park as its index. `/`, `/auth/callback` and `/status` stay outside it and need no session.
- Tests are next to the code they test. The app's tests render it through `App` with React Testing Library, answer the API with MSW, and replace Phaser with the fake in `test/fakePhaser.ts` through `vi.mock` in the setup, because Phaser cannot load or draw in jsdom. They replace `react-oidc-context`'s `AuthProvider` and `useAuth` with the fake session in `test/fakeAuth.ts` the same way, which behaves like the library: a sign-in or sign-out never rejects, a failure sets `auth.error` with its `source`, and each state change gives a new `auth` object, and `vite.config.ts` gives them made-up `VITE_COGNITO_*` values, so no test reaches Cognito. `eslint.config.test.ts` renders nothing: it lints code with the project's own ESLint config, to prove each import rule fails when broken.

### Web login

The web logs the User in with Cognito's Managed Login through `react-oidc-context` and `oidc-client-ts`, with the authorization code flow and PKCE and the scopes `openid email profile`.

- Its settings come from `VITE_COGNITO_AUTHORITY` (the User Pool's issuer), `VITE_COGNITO_CLIENT_ID` (the public app client) and `VITE_COGNITO_DOMAIN` (the Managed Login domain) in `apps/web/.env`, whose template is `apps/web/.env.example` ([ADR-0007](adr/0007-one-env-file-per-app.md)). None is a secret. Vite builds them into the page. `core/auth.ts` reads them, and a missing one stops the app at startup with a message that names it.
- `App.tsx` wraps everything in `AuthProvider`. The session is kept in `localStorage`, so it survives new tabs and browser restarts. Cognito does not publish its logout URL, so `core/auth.ts` gives it to the library as `<VITE_COGNITO_DOMAIN>/logout`.
- The guard `RequireAuth` is the layout route of `/app`. Its hook `useEnsureSession` makes sure there is a session: without one, and once the session has loaded, it first renews it with the refresh token, if there is one, and only if that fails sends the User to Managed Login's login page, with the page asked for (path, query and hash) in the `state` of `signinRedirect`. With a session, the guard asks for the User with `useMe` and draws the page only once `GET /api/me` has answered, so the User exists in the database from their first login. While it waits it shows "Loading…".
- Each API function that needs a session takes the access token as a parameter and sends it as `Authorization: Bearer <access token>`; `core/client.ts` adds nothing to the requests, and there is no middleware. Today only `getMe` does. Its hook, `useMe`, takes the token from `useAuth`, runs only with a session, and keeps the User in TanStack Query's cache for every page that needs it, under the key `["me", <Cognito sub>]`, so another User who logs in without the page reloading is asked for again: it does not ask again when the User returns to the tab. It retries a failed call, but not a 401.
- When `GET /api/me` answers 401, the API refused the token: the guard sends the User straight to Managed Login's login page, once, with no silent renewal first, returning to the page asked for. Any other error shows the message "The game could not load your account." instead of the page. The same message shows when the login cannot start, so the User is never left on "Loading…": `signinRedirect` and `signinSilent` never reject, they keep the failure in `auth.error` with its `source`, and the guard reads one whose `source` is `signinRedirect`. A failed silent renewal does not show it, because the login still follows.
- Managed Login returns to `<origin>/auth/callback`, where `AuthProvider` exchanges the one-time code for tokens. `AuthCallbackPage` then goes, with `replace` so the code does not stay in the browser history, to the page in the `state` if it is an internal path (it starts with `/`, and not with `//` or `/\`), and to `/app` otherwise. A failed login shows its error and a link back to `/`. Without a code (for example, opened from the browser history) it goes to `/app` with a session, and shows an error and the link back to `/` without one.
- The Home's "Log in" opens Managed Login's login page, which links to its sign-up page. Its "Sign up" opens the sign-up page directly: a second `UserManager`, with the same settings but its authorization endpoint at `<VITE_COGNITO_DOMAIN>/signup`, which takes the same parameters as `/oauth2/authorize`. Its `state` and PKCE verifier go to `localStorage`, the store both share, so `AuthProvider` finishes a sign-up like a login. After either, the User lands on `/app`.
- "Log out", in `AppLayout`, clears the session and opens Cognito's `/logout` with `client_id` and `logout_uri` `<origin>/`, the names Cognito asks for, so the session also ends in Cognito and the User returns to the Home.

### API structure

The API in `apps/api` is a Python project managed with uv. Its code is organized by feature:

```
apps/api/
├── pyproject.toml        dependencies and the ruff, mypy and pytest settings
├── uv.lock
├── app/
│   ├── main.py           creates the FastAPI app and registers each feature's router under `/api`
│   ├── core/             only what every feature shares
│   │   ├── config.py     settings with pydantic-settings, from the environment or apps/api/.env
│   │   ├── database.py   the SQLAlchemy engine, session and the declarative base of every model
│   │   └── auth.py       checks the Cognito access token
│   ├── status/           one folder per feature
│   │   ├── router.py     HTTP: paths, status codes, dependencies
│   │   ├── service.py    the feature's rules
│   │   ├── repository.py the feature's queries
│   │   └── schemas.py    Pydantic request and response models
│   └── users/            the User: GET /api/me
│       ├── router.py, service.py, repository.py, schemas.py
│       ├── models.py     SQLAlchemy models of the feature's tables, when it has any: here User, for `users`
│       └── names.py      the random name a new User gets
├── scripts/
│   └── export_openapi.py prints the OpenAPI schema, for the web's types
└── tests/                tests mirror the app
    ├── core/
    ├── status/
    └── users/
```

Rules:

- The flow goes one way only: router → service → repository → database. A router never calls a repository, even when the service only passes the call on.
- A feature uses another feature only through its service, never through its repository or models.
- `core/` imports nothing from the features. What several features use goes in `core/`.
- Models map tables that Liquibase already created, all on the one `Base` in `core/database.py`. Columns the database fills, such as `id` and `created_at`, use a `server_default`.
- The API never creates or alters the schema: no `create_all()` and no Alembic ([ADR-0005](adr/0005-liquibase-owns-the-database-schema.md)). It reaches the database through `DATABASE_URL`.
- Every path starts with `/api`: `main.py` registers each router with that prefix, so no path is left for the web's pages.
- Tests call the API through FastAPI's `TestClient` and swap a feature's repository for a fake through `dependency_overrides`.

### Database connection

`core/database.py` holds one SQLAlchemy engine per process, with psycopg 3 (`psycopg[binary]`, which ships its own libpq, so it also runs on Lambda). It is synchronous, and so are the routes, services and repositories: on Lambda each container serves one request at a time, so async would add nothing. The API runs under uvicorn both locally and on AWS Lambda, where the AWS Lambda Web Adapter starts the same uvicorn app unchanged. The same settings work in both:

- No connection pool in the API (`NullPool`): each request opens its own connection and closes it at the end. On Neon the API uses the pooled endpoint, whose PgBouncer does the pooling ([ADR-0004](adr/0004-database-on-neon.md)). So a Lambda container frozen between requests never holds a stale connection. Connecting gives up after 10 s.
- `DATABASE_URL` is a libpq URL: `postgresql://user:password@host:port/database`. Since SQLAlchemy 2.1, `postgresql://` uses psycopg 3, so Neon's string is used exactly as Neon gives it, and psycopg hands its query to libpq.
- On Neon the URL must keep `?sslmode=require&channel_binding=require`. `sslmode=require` makes the connection use TLS, and `channel_binding=require` makes the server prove, during SCRAM authentication, that it knows the password and owns the TLS channel, so a server that is not Neon cannot pass. A local Postgres, which has no TLS, uses a plain URL.
- PgBouncer in transaction mode may run each transaction on a different server connection, so no prepared statement may outlive its transaction: psycopg prepares none (`prepare_threshold=None`).

`GET /api/status` reads the pgvector version from `pg_extension`. It answers 200 with `{"status": "ok", "database": "ok", "pgvector": "<version>"}`, or 503 with `{"status": "error", "database": "unreachable"}` when the database does not answer.

### Access token check

The web sends the Cognito access token, not the ID token, as `Authorization: Bearer <token>`. The dependency `get_cognito_sub` in `core/auth.py` checks it with PyJWT and returns its `sub`:

- The settings `COGNITO_REGION`, `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID` are required, so the API does not start without them. The issuer, `https://cognito-idp.<region>.amazonaws.com/<user pool id>`, and the JWKS, `<issuer>/.well-known/jwks.json`, come from them.
- Checks: an RS256 signature by a key in the User Pool's JWKS (no other algorithm is accepted), the issuer, `exp` with no leeway, the claims `exp`, `iss`, `sub`, `token_use` and `client_id` present, `token_use = access` (an ID token is rejected) and `client_id = COGNITO_CLIENT_ID`, because Cognito access tokens have no `aud`.
- One `PyJWKClient` per process (`get_jwks_client`) keeps the JWK set in memory. It fetches it again after 5 minutes, and again when a token has an unknown `kid`, so a Cognito key rotation needs no restart.
- No Bearer token, or a token that fails a check, answers 401 with `WWW-Authenticate: Bearer` and FastAPI's default body, `{"detail": "Not authenticated"}`. An expired token is a 401 too; the web then sends the User to log in again ([Web login](#web-login)). If the JWKS cannot be fetched within 5 seconds, the API logs a warning and answers 503 with FastAPI's default body, not a 401.

### Infrastructure

The AWS infrastructure is Terraform code in `infra/` ([ADR-0010](adr/0010-terraform-in-infra-with-state-in-s3.md)), in `us-east-1`, with every resource tagged `Project = tamagumi` through the AWS provider's `default_tags`:

```
infra/
├── README.md         how to apply the bootstrap and prod, and where prod's outputs go
├── bootstrap/        the S3 bucket for the Terraform state: versioned, encrypted, private, prevent_destroy
├── environments/
│   └── prod/         the only environment; local development also uses it. Creates the Cognito User Pool
└── modules/
    └── cognito/      the User Pool, its public web app client and its Managed Login domain
```

- The User applies the bootstrap by hand. Its state is a local file the User keeps outside the repo; its path is given at `terraform init`.
- Each environment keeps its state in the bucket under its own key, locked with `use_lockfile = true`, with no DynamoDB table.
- Prod creates, through the `cognito` module, a User Pool where a person signs up with email and password (the email is the username, verified with a code), with `deletion_protection` on; a public app client (no secret) for the web, with the authorization code flow, PKCE and the scopes `openid email profile`; and the Managed Login domain `tamagumi` (version 2, default branding). Default password policy and token lifetimes. Its callback and logout URLs are variables, for now only the local web's. Its outputs (User Pool id, client id, issuer, Managed Login domain URL) go into the `COGNITO_*` and `VITE_COGNITO_*` variables, as `infra/README.md` says.
- Each configuration pins the Terraform and AWS provider versions and commits its `.terraform.lock.hcl`. `.gitignore` keeps every `*.tfstate`, `*.tfstate.*` and `.terraform/` out of git.

## Main flows

### The first login

1. The User logs in with Cognito, and the web calls `GET /api/me` with the access token.
2. The API checks the token and takes its `sub` ([Access token check](#access-token-check)).
3. The API looks up the User by `cognito_sub`. If there is none, it inserts one with a random name, an English adjective and noun such as "Sleepy Mango" from the lists in `users/names.py`, with `ON CONFLICT (cognito_sub) DO NOTHING`, and looks it up again, so when two first calls race both answer the User that was inserted first.
4. The API answers 200 with `{"id": "<uuid>", "name": "<name>"}`. Later calls answer the same User; an existing name never changes. Without a valid token it answers 401.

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
3. The API builds the prompt: the Gummy's Personality and Quirk, the User's current name, its recent conversation and its Memories. Memories say "the User", never the name ([ADR-0011](adr/0011-memories-refer-to-the-user-by-role.md)).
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

| Part           | Technology                                                                       | Why                                                                                                                              | ADR                                                                                                  |
| -------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Frontend       | React + Phaser                                                                   | A 2D world in the browser                                                                                                        |                                                                                                      |
| Backend        | Python + FastAPI + Pydantic                                                      | Most AI engineering material is in Python; Pydantic validates structured output                                                  | [0003](adr/0003-python-fastapi-backend.md)                                                           |
| Database       | Postgres + pgvector on Neon                                                      | Free, and one database holds both the game and the Memory embeddings                                                             | [0004](adr/0004-database-on-neon.md)                                                                 |
| Migrations     | Liquibase                                                                        | Known and reliable; the only tool that changes the schema                                                                        | [0005](adr/0005-liquibase-owns-the-database-schema.md), [0006](adr/0006-liquibase-project-layout.md) |
| Login          | AWS Cognito                                                                      | Ready-made login on AWS                                                                                                          |                                                                                                      |
| LLM            | OpenAI `gpt-6-luna`, called directly with the `openai` SDK and the Responses API | Cheap, Structured Outputs force the answer's format, and the model is a setting                                                  | [0009](adr/0009-call-openai-directly-without-a-gateway.md)                                           |
| Hosting        | AWS                                                                              | The API runs on AWS Lambda through AWS Lambda Web Adapter, with uvicorn unchanged; the rest of the hosting is still to be chosen |                                                                                                      |
| Infrastructure | Terraform, with its state in S3                                                  | Infrastructure as code; one bootstrap creates the state bucket, locked with `use_lockfile`                                       | [0010](adr/0010-terraform-in-infra-with-state-in-s3.md)                                              |
