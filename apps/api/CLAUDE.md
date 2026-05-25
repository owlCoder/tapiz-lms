# AGENTS.md

## Goal
Keep the codebase clean, predictable and easy to extend.

## Mandatory rules
1. Use aliases (`@Domain`, `@Application`, `@Infrastructure`, `@Presentation`, `@shared`) for internal imports instead of deep relative paths.
2. Do not use `console.*` in runtime code.
3. Repository layer must log DB operation errors through the injected/app logger path.
4. Keep controllers/routes thin. Business logic belongs to Application services.
5. Follow Result pattern (`Ok/Err`) and shared error codes for predictable API responses.

## Design constraints
1. SRP: one class, one clear responsibility.
2. OCP: prefer strategy/composition over `if/else` growth (especially in auth/role flows).
3. Dependency inversion: depend on Domain interfaces, not concrete infrastructure.
4. Avoid cross-layer leakage (no DB details in Presentation).

## Refactor checklist
1. Typecheck must stay green (`npm run typecheck`).
2. Build must pass (`npm run build`).
3. Remove dead/unused imports and code paths.
4. Add guards for required IDs/foreign keys before DB insert/update.
5. Prefer deterministic mapping from unknown DB payloads to explicit DTO types.

## Performance and reliability
1. Batch DB reads/writes where possible.
2. Avoid repeated expensive object wrapping; cache wrappers when introducing proxies.
3. Be explicit about nullable fields and fallbacks to avoid runtime crashes.
4. Keep hot-path route logic minimal.

## Documentation policy
1. `README.md` explains run/build/deploy basics and architecture.
2. `/api/docs` route index is auto-generated from `app.routes`.
3. If API shape changes, update schemas/contracts first, then implementation.
