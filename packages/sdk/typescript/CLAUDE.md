# tapiz-lms / packages/sdk/typescript Rules

Published as `@tapizlabs/sdk`. Consumed by `apps/web` (and the wider Tapiz ecosystem) via subpath exports (`@tapizlabs/sdk/auth`, `@tapizlabs/sdk/contracts`, etc.). See [`MAP.md`](MAP.md) for the hand-written-vs-generated split.

## Rules

- `src/resources/<domain>/` is the oracle consumers actually import — edit it directly for any SDK behavior change. Never route a consumer-facing change only through `src/generated/`.
- `src/generated/` is regenerated wholesale by `packages/sdk/generator` on every `npm run generate:sdk:ts` run (from repo root). Do not hand-edit anything under it; changes will be silently discarded.
- A resource method's request/response shape must match its `apps/api` route or contract exactly — check the corresponding `Presentation/contracts/<domain>/` (if migrated) or `Presentation/schemas/<domain>/` (if legacy) before changing a method signature.
- Keep the public subpath list (`package.json` `exports`) in sync with `src/resources/` — every resource domain should be reachable via its own subpath, matching what `apps/web/CLAUDE.md`'s "Available subpaths" list documents.
- No `any` in public method signatures — use the shared contract/DTO types from `src/contracts`/`src/models`.
- This package is an npm workspace (`tapiz-lms` root `workspaces`), not a separately published-and-installed dependency: `apps/web/node_modules/@tapizlabs/sdk` is a symlink npm creates back to this directory, so local changes are picked up immediately by consumers in this monorepo — no build/copy/publish step needed for local dev. (`npm install` at the repo root must be re-run if that symlink ever goes stale/broken, e.g. after moving the clone.) `npm publish` only matters if this package is ever consumed *outside* this monorepo.

## Checks

```bash
npm run build       # tsc -p tsconfig.json — must cover src/generated cleanly too
npm run typecheck
npm test
```
