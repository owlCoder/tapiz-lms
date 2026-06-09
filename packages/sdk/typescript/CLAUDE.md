# tapiz-sdk Rules

Framework-agnostic TypeScript SDK for Tapiz APIs. Published as `@tapizlabs/sdk`.

## Structure

- `src/resources/<resource>/`: one service file per resource (`*Service.ts`), barrel `index.ts`.
- `src/models/`: shared request/response types grouped by domain.
- `src/contracts/`: shared contract types re-exported to consumers.
- `src/client/apiClient.ts`: axios instance — do not import axios directly anywhere else.
- `src/config/sdkConfig.ts`: runtime config (base URLs, env flags).
- `src/factory/createTapizSdk.ts`: single entry point for SDK initialization.
- `src/errors/TapizApiError.ts`: error class used across all services.

## Rules

- Each resource has exactly one service object exported from `src/resources/<resource>/<resource>Service.ts`.
- Service methods call `apiClient` (get/post/put/patch/delete) and return the axios response.
- Do not add business logic or transformation inside services — keep them as thin API wrappers.
- Every new resource must be: added to `src/resources/index.ts`, added to `package.json` exports, and registered in `createTapizSdk` factory.
- Types for request payloads and response shapes go in `src/models/<resource>/`.
- Do not import from `tapiz-rest-api` or any other workspace package.
- Avoid `any`; use explicit types or `z.infer<typeof schema>` where Zod is used.

## Adding a new resource

1. Create `src/resources/<resource>/<resource>Service.ts` with the service object.
2. Create `src/resources/<resource>/index.ts` that re-exports the service.
3. Add to `src/resources/index.ts`: import + named export + `export * from "./<resource>"`.
4. Add subpath to `package.json` exports: `"./<resource>": { "types": ..., "import": ... }`.
5. Add models to `src/models/<resource>/` if needed.

## Checks

```bash
npm run typecheck
npm run test
```

## Publishing

Current version: `0.1.2`. Bump with `npm version patch|minor|major` before publishing.
After publishing, update `@tapizlabs/sdk` version in `tapiz-reactjs-ui/package.json` and run `npm install`.
