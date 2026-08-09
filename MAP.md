# tapiz-lms — Map

Root navigation index for the npm-workspaces monorepo. Read the relevant
workspace map before exploring its source tree.

## Workspaces

| Workspace | Map | Start here |
|---|---|---|
| `apps/api` | [`apps/api/MAP.md`](apps/api/MAP.md) | Hono routes, contracts, services, repositories |
| `apps/web` | [`apps/web/MAP.md`](apps/web/MAP.md) | React features, pages, SDK usage |
| `apps/android` | [`apps/android/MAP.md`](apps/android/MAP.md) | Student/assistant Compose client |
| `apps/android-admin` | [`apps/android-admin/MAP.md`](apps/android-admin/MAP.md) | Separate admin Gradle root |
| `packages/sdk/typescript` | [`packages/sdk/typescript/MAP.md`](packages/sdk/typescript/MAP.md) | Hand-written SDK facade and generated client |
| `packages/sdk/android` | [`packages/sdk/android/MAP.md`](packages/sdk/android/MAP.md) | Generated Kotlin `:sdk-android` library |
| `packages/sdk/generator` | [`packages/sdk/generator/MAP.md`](packages/sdk/generator/MAP.md) | OpenAPI and SDK generation scripts |

## Contract boundary

`apps/api/src/Presentation/contracts/` contains 41 domains (verified 2026-08-09). Each manifest is
the source of truth for live Hono routing, OpenAPI and SDK generation. New
endpoints start there; the few deliberate exceptions are documented in
[`apps/api/CLAUDE.md`](apps/api/CLAUDE.md).

Important invariants:

- `respond()` validates every contracted success response at runtime.
- `clientTargets` controls whether an operation reaches the Android SDK.
- OpenAPI generation must remain independent of DB, `app.ts` and Infrastructure imports.
- Use `z.int()` for integer/map values; bare numeric schemas can generate invalid Kotlin types.
- Legacy number-or-numeric-string request unions stay TypeScript-only when Kotlin cannot represent them.

## Generation

Run from this directory:

```bash
npm run generate:openapi
npm run generate:sdk:ts
npm run generate:sdk:android
npm run generate:contracts
npm run generate:contracts:check
```

Never hand-edit `packages/sdk/*/src/generated/`; edit contracts or SDK
facades, regenerate, then inspect the diff.

## Where to look

| Task | Start here |
|---|---|
| Add an API endpoint | `apps/api/src/Presentation/contracts/<domain>/` |
| Change API business rules | `apps/api/src/Application/services/` |
| Add a web API call | `packages/sdk/typescript/src/resources/<domain>/` |
| Add a web feature | `apps/web/src/features/<feature>/` and its page |
| Add/change Android UI | `apps/android/app/src/main/java/rs/tapizlabs/lms/ui/` |
| Regenerate clients | `npm run generate:contracts` |
| Check the canonical implemented-feature inventory | [`../_local/reference/lms/tapiz-lms-features.md`](../_local/reference/lms/tapiz-lms-features.md) |
| Review genuinely new feature proposals | [`../_local/reference/lms/lms-feature-proposals-backlog.md`](../_local/reference/lms/lms-feature-proposals-backlog.md) |

Keep this index manual and short. Auto-generated structure belongs only inside
`AUTO:START` / `AUTO:END` blocks in per-workspace maps.
