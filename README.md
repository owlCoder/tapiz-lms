# Tapiz LMS

Tapiz LMS is the teaching and learning hub for the Tapiz ecosystem: subjects,
materials, grades, attendance, scoresheets, quizzes, documents, decks, forms,
timetables, resource booking, office hours, agenda, notifications, SSO/OAuth,
licensing and operational status.

The repository is an npm-workspaces monorepo:

| Workspace | Role |
|---|---|
| `apps/api` | Hono REST API, Clean Architecture, Vercel-compatible server |
| `apps/web` | React/Vite SPA; all API access goes through `@tapizlabs/sdk` |
| `apps/android` | Role-aware Kotlin/Compose client for students and assistants |
| `apps/android-admin` | Separate Kotlin/Compose admin client |
| `packages/sdk/typescript` | Hand-written TypeScript facade plus generated client |
| `packages/sdk/android` | Generated Kotlin SDK as the `:sdk-android` library module |
| `packages/sdk/generator` | OpenAPI → TypeScript/Kotlin SDK generation |

## Local development

From this directory:

```bash
npm install
npm run --workspace=apps/api dev   # http://localhost:3001
npm run --workspace=apps/web dev   # http://localhost:5173
```

The API needs the variables in `apps/api/.env`; the web app uses
`apps/web/.env` and points to the local API by default. The API health check is
`http://localhost:3001/api/health`.

## Contracts and SDKs

The API has 41 contract-first domains (verified 2026-08-09). A contract manifest drives Hono routing,
OpenAPI and SDK generation. Use the root scripts after changing a contract:

```bash
npm run generate:openapi
npm run generate:sdk:ts
npm run generate:sdk:android
npm run generate:contracts       # all three steps
npm run generate:contracts:check # CI drift check
```

Generated SDK output is never hand-edited. See [`MAP.md`](MAP.md) for the
navigation index and [`apps/api/CLAUDE.md`](apps/api/CLAUDE.md) for contract
exceptions and backend invariants.

## Architecture

```text
apps/web / apps/android / external clients
                    │
          @tapizlabs SDK + OpenAPI
                    │
       apps/api: routes → services → repositories
                    │
             PostgreSQL + Valkey
                    │
     tapiz-services: mail / storage / PDF / Excel
```

LMS owns identity, entitlements and tenant/institution rules. Other Tapiz
products are spokes: they use LMS for login and entitlement claims, not for
per-request runtime dependencies.

## Documentation

- [`MAP.md`](MAP.md) — repository and workspace navigation.
- [`apps/api/MAP.md`](apps/api/MAP.md) — API structure and domain entry points.
- [`apps/web/MAP.md`](apps/web/MAP.md) — frontend features and routes.
- [`apps/android/MAP.md`](apps/android/MAP.md) — Android structure and SDK use.
- [`apps/api/README.md`](apps/api/README.md) — API setup and environment.
- [`apps/api/CLAUDE.md`](apps/api/CLAUDE.md) — "Migrations / prod schema state" section for schema state (Drizzle-first, `npm run db:push`).
- [`CHANGELOG.md`](CHANGELOG.md) — user-facing release history.
- [`../_local/reference/lms/tapiz-lms-features.md`](../_local/reference/lms/tapiz-lms-features.md) — canonical implemented-feature inventory across API, web and Android.
- [`../_local/reference/lms/lms-feature-proposals-backlog.md`](../_local/reference/lms/lms-feature-proposals-backlog.md) — deduplicated proposals that are not implemented.
