# tapiz-lms / packages/sdk/generator Rules

Zero-runtime-dependency package: scripts that drive `@openapitools/openapi-generator-cli` to produce the TypeScript SDK from `apps/api`'s OpenAPI document. Not imported by anything at runtime — only invoked via root `npm run generate:*` scripts. See [`MAP.md`](MAP.md) for the pipeline.

## Rules

- This package has no `src/`; it has `scripts/` (the generator drivers) and `config/` (openapi-generator JSON configs). Keep it that way — don't add app code here.
- The OpenAPI spec it reads (`apps/api/openapi/openapi.json`) must already be manifest-driven (see `apps/api/src/presentation/openapi/buildOpenApiDocument.ts`) — this package never talks to the DB or imports API app code.
- Pin `@openapitools/openapi-generator-cli` to an exact version (no `^`/`~`) — generator output can change between minor versions and silently break the generated SDK.
- `typescript-axios` codegen requires `apiPackage`/`modelPackage` in the config when `withSeparateModelsAndApi: true` — do not remove these keys.
- On Windows, `execFileSync` calling the `.cmd` shim under `node_modules/.bin/` requires `shell: process.platform === "win32"`; the CLI binary itself resolves from the monorepo **root** `node_modules/.bin/`, not this package's own (workspace devDependency binaries hoist to root).
- After regenerating the SDK, diff it against the corresponding hand-written oracle (`packages/sdk/typescript/src/resources/*`) before trusting it — generator output is not reviewed by a human by default.
- Do not hand-edit anything generated under `packages/sdk/typescript/src/generated/` — it is overwritten on every run.

## Checks

```bash
npm run generate:contracts        # from repo root: openapi + SDK
npm run generate:contracts:check  # same, then fails on git diff (CI drift check)
```
