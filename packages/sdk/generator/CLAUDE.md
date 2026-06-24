# tapiz-lms / packages/sdk/generator Rules

Zero-runtime-dependency package: scripts that drive `@openapitools/openapi-generator-cli` to produce the TypeScript and Kotlin SDKs from `apps/api`'s OpenAPI document. Not imported by anything at runtime — only invoked via root `npm run generate:*` scripts. See [`MAP.md`](MAP.md) for the pipeline.

## Rules

- This package has no `src/`; it has `scripts/` (the generator drivers) and `config/` (openapi-generator JSON configs). Keep it that way — don't add app code here.
- The OpenAPI spec it reads (`apps/api/openapi/openapi.json`) must already be manifest-driven (see `apps/api/src/Presentation/openapi/buildOpenApiDocument.ts`) — this package never talks to the DB or imports API app code.
- Pin `@openapitools/openapi-generator-cli` to an exact version (no `^`/`~`) — generator output can change between minor versions and silently break the generated SDKs.
- `typescript-axios` codegen requires `apiPackage`/`modelPackage` in the config when `withSeparateModelsAndApi: true` — do not remove these keys.
- Android gets a filtered spec (`scripts/filterAndroidSpec.ts`), not the full one — never point `generateAndroid.ts` at the unfiltered `openapi.json`.
- On Windows, `execFileSync` calling the `.cmd` shim under `node_modules/.bin/` requires `shell: process.platform === "win32"`; the CLI binary itself resolves from the monorepo **root** `node_modules/.bin/`, not this package's own (workspace devDependency binaries hoist to root).
- After regenerating either SDK, diff it against the corresponding hand-written oracle (`packages/sdk/typescript/src/resources/*` for TS, `apps/android/.../TapizApi.kt` for Kotlin) before trusting it — generator output is not reviewed by a human by default.
- Do not hand-edit anything generated under `packages/sdk/typescript/src/generated/` or `packages/sdk/android/src/main/kotlin/generated/` — it is overwritten on every run.

## Checks

```bash
npm run generate:contracts        # from repo root: openapi + both SDKs
npm run generate:contracts:check  # same, then fails on git diff (CI drift check)
```
