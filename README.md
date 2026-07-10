# Tapiz LMS

Learning management system for the Tapiz ecosystem — teaching/learning core (subjects, materials, grades, attendance, scoresheet, knowledge/quizzes, office hours, todos, forms) plus ecosystem-wide identity (SSO/OAuth) and licensing.

npm-workspaces monorepo:

| Workspace | Role |
|---|---|
| `apps/api` | Hono REST API, Clean Architecture, deployed as Vercel Serverless functions |
| `apps/web` | React/Vite SPA, feature-based structure |
| `apps/android` | Kotlin/Compose native client (student + assistant roles) |
| `apps/android-admin` | Kotlin/Compose native client (admin role), separate Gradle root |
| `packages/sdk/typescript` | `@tapizlabs/sdk` — hand-written facade + generated client, consumed by `apps/web` |
| `packages/sdk/android` | Generated Kotlin SDK (`:sdk-android`), consumed by `apps/android` / `apps/android-admin` |
| `packages/sdk/generator` | openapi-generator-cli scripts driving both SDKs from `apps/api`'s OpenAPI doc |

## Getting started

```bash
npm install
npm run --workspace=apps/api dev
npm run --workspace=apps/web dev
```

## SDK / contract generation

```bash
npm run generate:openapi          # apps/api contracts -> apps/api/openapi/openapi.json
npm run generate:sdk:ts           # openapi.json -> packages/sdk/typescript/src/generated
npm run generate:sdk:android      # openapi.json -> packages/sdk/android (filtered)
npm run generate:sdk              # both SDKs
npm run generate:contracts        # openapi + both SDKs
npm run generate:contracts:check  # regenerate then fail on drift (CI gate)
```

## Docs

Start with [`MAP.md`](MAP.md) for repo navigation, then the per-workspace `MAP.md`/`CLAUDE.md` it links to.
