# Tapiz LMS

**Tapiz LMS** is the teaching, learning, and academic-operations hub of the Tapiz ecosystem.
It brings course delivery, assessment, authoring, scheduling, collaboration, and institution-level
workflows into one product surface, backed by a contract-first API and generated client SDKs.

> Web: [tapiz.site](https://tapiz.site) · Release history: [`CHANGELOG.md`](CHANGELOG.md) · Repository map: [`MAP.md`](MAP.md)

## What is in Tapiz LMS

Tapiz is broader than a traditional gradebook. The current product surface includes:

- **Teaching & subjects** — subjects, materials, announcements, attendance, grades, scoresheets,
  office hours, teams, notifications, and student-facing course workflows.
- **Assessment** — quizzes, exams, question workflows, practice/review flows, grading, and results.
- **Content authoring** — Tapiz Documents and Tapiz Decks/Slides, reusable subject media libraries,
  portable `.tapizdoc` / `.tapizdeck` archives, sharing, collaboration, and PDF export.
- **Planning & operations** — timetables, agenda/work calendar, resource booking, workload/course
  planning, and academic administration workflows.
- **Platform** — SSO/OAuth, licensing and entitlements, operational status, localization, audit-safe
  API contracts, and role-aware web/Android clients.

The canonical feature inventory is maintained outside the source tree in
[`../_local/reference/lms/tapiz-lms-features.md`](../_local/reference/lms/tapiz-lms-features.md).
The source folders describe technical ownership boundaries, not a separate product roadmap.

## Repository layout

This repository combines npm workspaces with two Gradle-based Android applications.

| Path | Role |
|---|---|
| `apps/api` | Hono REST API, Clean Architecture, PostgreSQL/Valkey, Vercel-compatible server |
| `apps/web` | React + TypeScript + Vite SPA; product UI and browser authoring tools |
| `apps/android` | Kotlin/Compose client for students and assistants |
| `apps/android-admin` | Separate Kotlin/Compose administration client |
| `packages/sdk/typescript` | Hand-written TypeScript facade plus generated API client |
| `packages/sdk/android` | Generated Kotlin SDK exposed as the `:sdk-android` library module |
| `packages/sdk/generator` | OpenAPI → TypeScript/Kotlin SDK generation tooling |

The root npm workspace currently includes `apps/api`, `apps/web`, `packages/sdk/typescript`, and
`packages/sdk/generator`. Android projects are built with Gradle rather than npm workspaces.

## Quick start

### 1. Install JavaScript dependencies

```bash
npm install
```

### 2. Configure the API

Copy/fill `apps/api/.env` from `apps/api/.env.example`. Local API development needs PostgreSQL and
Valkey/Redis connectivity plus the required secrets. See [`apps/api/README.md`](apps/api/README.md)
for the current environment-variable list.

### 3. Run API and web app

From the repository root, in separate terminals:

```bash
npm run --workspace=apps/api dev
npm run --workspace=apps/web dev
```

Default local endpoints:

- Web: `http://localhost:5173`
- API: `http://localhost:3001`
- API health: `http://localhost:3001/api/health`

`apps/web/.env` is configured for local development; review it when changing API origins or external
service integrations.

## Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                       Client surfaces                       │
│        apps/web · apps/android · external clients          │
└─────────────────────────────┬───────────────────────────────┘
                              │
                    @tapizlabs SDK + OpenAPI
                              │
┌─────────────────────────────▼───────────────────────────────┐
│                         apps/api                            │
│      contracts → routes → application services → repos     │
└─────────────────────────────┬───────────────────────────────┘
                              │
                    PostgreSQL + Valkey
                              │
┌─────────────────────────────▼───────────────────────────────┐
│                    Tapiz service layer                     │
│            storage · mail · PDF · Excel services           │
└─────────────────────────────────────────────────────────────┘
```

### Core boundaries

- **Contracts are the API source of truth.** Contract manifests drive live Hono routing, OpenAPI,
  and generated SDK operations.
- **Web API access goes through `@tapizlabs/sdk`.** Feature code should not create parallel raw HTTP
  clients for contracted LMS endpoints.
- **Generated SDK code is never hand-edited.** Change contracts/facades, regenerate, then review the
  generated diff.
- **Identity and entitlements belong to LMS.** Other Tapiz products consume LMS login/claims without
  introducing a per-request runtime dependency on LMS for their own domain logic.

For implementation entry points and contract exceptions, start with [`MAP.md`](MAP.md) and
[`apps/api/CLAUDE.md`](apps/api/CLAUDE.md).

## Contracts and SDK generation

The API is contract-first. After changing a contract, run the relevant generator from the repository
root:

```bash
npm run generate:openapi
npm run generate:sdk:ts
npm run generate:sdk:android
npm run generate:contracts
npm run generate:contracts:check
```

`generate:contracts:check` is the drift check: generated OpenAPI/SDK output must match the committed
contract definitions.

## Development checks

Useful checks before promoting `dev`:

```bash
# API
npm run --workspace=apps/api typecheck
npm run --workspace=apps/api lint
npm run --workspace=apps/api test
npm run --workspace=apps/api build

# Web
npm run --workspace=apps/web typecheck
npm run --workspace=apps/web lint
npm run --workspace=apps/web test
npm run --workspace=apps/web audit:cycles
npm run --workspace=apps/web audit:locales
npm run --workspace=apps/web build

# Contract drift
npm run generate:contracts:check
```

The web app also exposes focused audits such as `audit:dead`, `audit:font-scale`, and
`audit:plan-catalog`; see [`apps/web/package.json`](apps/web/package.json) for the current command set.

## Branch workflow

- `dev` is the integration branch for active development.
- `main` is the release branch.
- Prefer keeping `main` behind `dev` until the current development batch is verified, then promote
  with a **fast-forward** when histories permit it.
- Avoid direct feature work on `main`.

This keeps release history linear and makes it clear which commit is actually deployed/promoted.

## Data and schema changes

The API uses Drizzle for database schema work. Follow the current production-schema guidance in
[`apps/api/CLAUDE.md`](apps/api/CLAUDE.md), especially the **Migrations / prod schema state** section,
and use the documented `db:push` flow rather than inventing a second migration path.

## Documentation map

| Document | Purpose |
|---|---|
| [`MAP.md`](MAP.md) | Root navigation and repository entry points |
| [`apps/api/MAP.md`](apps/api/MAP.md) | API domains, contracts, services, repositories |
| [`apps/web/MAP.md`](apps/web/MAP.md) | Web pages, features, hooks, and SDK boundaries |
| [`apps/android/MAP.md`](apps/android/MAP.md) | Android application structure |
| [`apps/android-admin/MAP.md`](apps/android-admin/MAP.md) | Android admin application structure |
| [`apps/api/README.md`](apps/api/README.md) | API setup, environment, Vercel, scheduled jobs |
| [`apps/web/README.md`](apps/web/README.md) | Web architecture and frontend development rules |
| [`CHANGELOG.md`](CHANGELOG.md) | Repository/user-facing release history |
| [`apps/web/public/changelog.json`](apps/web/public/changelog.json) | Structured changelog consumed by the public web UI |

## Working on a feature

A few common starting points:

| Goal | Start here |
|---|---|
| Add or change an API endpoint | `apps/api/src/Presentation/contracts/<domain>/` |
| Change API business logic | `apps/api/src/Application/services/` |
| Add a TypeScript SDK facade call | `packages/sdk/typescript/src/resources/<domain>/` |
| Add/change a web feature | `apps/web/src/features/<feature>/` and the owning page |
| Change Documents/Decks authoring | `apps/web/src/features/documents/` / `apps/web/src/features/slides/` |
| Change shared media/file behavior | `apps/api/src/Application/services/media/` + SDK media contracts |
| Add/change Android UI | `apps/android/app/src/main/java/rs/tapizlabs/lms/ui/` |
| Regenerate clients | `npm run generate:contracts` |

Read the relevant workspace `MAP.md` before exploring deeply; the maps are maintained specifically to
avoid rediscovering repository structure from scratch.
