# Tapiz LMS

Powered by [Stative Software Solutions](https://stative.nl)

**Tapiz LMS** brings course delivery, assessment, authoring, scheduling and
institution workflows into one product, backed by a contract-first API and
generated client SDKs. It is a standalone product: it has its own accounts and sign-in,
and it is the source of its own plans and licenses.

> Web: [tapizlms.vercel.app](https://tapizlms.vercel.app) · Release history: [`CHANGELOG.md`](CHANGELOG.md) · Map: [`MAP.md`](MAP.md)

## Product surface

- **Teaching & subjects:** subjects, materials, announcements, QR and manual
  attendance, scoresheets with formulas, office hours, teams, notifications.
- **Assessment:** quizzes, exams and exam papers, question banks, flashcards,
  forms, grading and results.
- **Authoring:** Tapiz Documents and Decks (content stored in Tapiz Storage, one
  object per version), subject media libraries, `.tapizdoc` / `.tapizdeck`
  archives, PDF export.
- **Planning & administration:** agenda, academic and release calendars, course
  design/health/preview, institutions, bulk student approval.
- **Platform:** own accounts with TOTP 2FA and ALTCHA bot protection, licenses and plans, API keys, webhooks, SIS sync,
  status page, five languages (sr, sr-Cyrl, en, fr, hu).

The implemented-feature inventory lives outside the repo in
[`../_local/reference/lms/tapiz-lms-features.md`](../_local/reference/lms/tapiz-lms-features.md).

## Repository layout

| Path | Role |
|---|---|
| `apps/api` | Hono REST API, Clean Architecture, MySQL 8.4 (Drizzle) + Valkey, runs on Vercel and as a standalone Node server |
| `apps/web` | React + TypeScript + Vite SPA |
| `apps/android` | Kotlin/Compose client for students and assistants (Gradle) |
| `apps/android-admin` | Kotlin/Compose administration client (Gradle) |
| `packages/ui` | `@tapizlabs/ui` design system (local workspace, not published) |
| `packages/sdk/typescript` | `@tapizlabs/sdk`: hand-written facade plus generated client |
| `packages/sdk/android` | Generated Kotlin SDK (`:sdk-android`) |
| `packages/sdk/generator` | OpenAPI to TypeScript/Kotlin generation |
| `ops/local-mysql` | Local Docker stack: MySQL, Valkey, MinIO, Storage, TLS gateway |

Production runs on Vercel: `tapiz` (web), `tapiz-rest-api` (API) and the
`tapiz-services` utilities (pdf, excel, mail, mailbox, storage).

## Local development

```bash
npm install
node ops/local-mysql/init-env.mjs          # once: Docker .env
node ops/local-mysql/init-api-env.mjs      # once: ops/local-mysql/api.env with fresh secrets
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
(cd apps/api && set -a && . ../../ops/local-mysql/api.env && set +a && npm run db:migrate && npm run seed:demo)  # schema + demo data
npm run dev:local --workspace=apps/api     # API on http://localhost:3001
npm run dev:local --workspace=apps/web     # web on http://localhost:5173
```

`dev:local` runs the web against the local stack (mode `mysql-local`). Details, the Storage
service and the production-shaped profile: [`ops/local-mysql/README.md`](ops/local-mysql/README.md).
A database from scratch: [`apps/api/SETUP-FROM-SCRATCH.md`](apps/api/SETUP-FROM-SCRATCH.md).

## Architecture

```text
apps/web · apps/android · external clients
            │  @tapizlabs/sdk + OpenAPI
            ▼
apps/api   contracts → routes → services → repositories
            │
MySQL 8.4 (Aiven) + Valkey      Tapiz services: storage · mail · mailbox · pdf · excel
```

- **Contracts are the API source of truth:** contract manifests drive Hono
  routing, OpenAPI and both SDKs.
- **The web calls the API only through `@tapizlabs/sdk`.**
- **Generated SDK code is never hand-edited:** change contracts or facades,
  regenerate, review the diff.

Entry points: [`MAP.md`](MAP.md), [`apps/api/AGENTS.md`](apps/api/AGENTS.md),
[`apps/web/AGENTS.md`](apps/web/AGENTS.md).

## Running your own instance

The web app and the API need MySQL 8.4 (or a compatible service) and Valkey. Everything else
is a separate service from `tapiz-services`; a feature whose service is not configured does
not work, the rest of the product does.

| Part | Used for | API settings | Web settings |
|---|---|---|---|
| MySQL + Valkey | all data, sessions, attendance and quiz buffers | `DB_*`, `VALKEY_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL` | `VITE_TAPIZ_REST_API_URL` |
| `storage` | every uploaded file, document and slide bodies | `STORAGE_SERVICE_URL`, `STORAGE_SERVICE_SECRET` | `VITE_TAPIZ_STORAGE_API_URL` (admin screens) |
| `mail` | 2FA codes, password reset, student credentials, notifications | `MAIL_SERVICE_URL`, `MAIL_SERVICE_SECRET` | |
| `pdf`, `excel` | exports and invoices; they accept only a signed-in user, so they need the same `JWT_SECRET` | `PDF_SERVICE_URL`, `PDF_SERVICE_SECRET`, `EXCEL_SERVICE_URL` | `VITE_TAPIZ_PDF_API_URL`, `VITE_TAPIZ_EXCEL_API_URL` |
| `mailbox` (optional) | webmail inside the product | `MAILBOX_SERVICE_URL`, `MAILBOX_SERVICE_SECRET` | |

The full list of variables is in [`apps/api/.env.example`](apps/api/.env.example). Scheduled
jobs (attendance and quiz flush, digests, retention) are run by the workflows in
`.github/workflows`; a self-hosted instance has to call the same endpoints with `CRON_SECRET`.

## Schema changes

Edit the Drizzle schema in `apps/api/src/Infrastructure/db/schema/`, then
`npm run db:generate --workspace=apps/api -- --name <change>`, review the SQL in
`apps/api/drizzle/` and apply it with `npm run db:migrate`. `db:push` only works
against the local stack. Production schema changes are a separately approved step.

## Contracts and SDK

```bash
npm run generate:contracts:ts         # OpenAPI + TypeScript SDK
npm run generate:contracts:ts:check   # drift check (CI)
```

CI checks the TypeScript client; regenerate the Android client with
`npm run generate:sdk:android` when Android work needs new contracts.

## Checks before pushing

```bash
npm run typecheck --workspace=apps/api && npm run lint --workspace=apps/api && npm run build --workspace=apps/api && npm test --workspace=apps/api
npm run build --workspace=@tapizlabs/sdk && npm test --workspace=@tapizlabs/sdk
npm run lint --workspace=apps/web && npm run typecheck --workspace=apps/web && npm test --workspace=apps/web
npm run audit:locales --workspace=apps/web && npm run audit:cycles --workspace=apps/web
npm run generate:contracts:ts:check
```

## Branches

`dev` is the working branch. `main` is the release branch and is promoted from
`dev` by fast-forward once a batch is verified.

## Owner and contact

© 2026 Danijel Jovanović (Stative Software Solutions). All rights reserved.

- Website: <https://stative.nl>
- Support: <support@stative.nl>

The `@tapizlabs/*` package scope, the `rs.tapizlabs.*` application ids and the
current domains are technical identifiers kept from the earlier name. Renaming
any of them is a separate, planned step.
