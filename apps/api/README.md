# Evident REST API

Backend API for attendance, score sheets, forms, materials, notifications and institution management.

## Stack
- Node.js + TypeScript
- Hono
- Drizzle ORM + PostgreSQL
- Valkey/Redis (cache + rate limit)

## Run
```bash
npm install
cp .env.example .env
npm run dev
```

## Quality checks
```bash
npm run typecheck
npm run build
```

## Architecture
- `src/Presentation`: HTTP routes, middleware, request validation.
- `src/Application`: use-case services (business logic orchestration).
- `src/Domain`: entities, DTOs, ports, repository/service interfaces.
- `src/Infrastructure`: DB repos, DI, cache, logging, external integrations.
- `src/shared`: cross-cutting utilities (result, error codes, config).

Dependency direction: `Presentation -> Application -> Domain <- Infrastructure`.

## Import aliases
Configured in `tsconfig.json`:
- `@Domain/* -> src/Domain/*`
- `@Application/* -> src/Application/*`
- `@Infrastructure/* -> src/Infrastructure/*`
- `@Presentation/* -> src/Presentation/*`
- `@shared/* -> src/shared/*`

Build uses `tsc-alias` to rewrite aliases in `dist`.

## API docs
- `GET /api/docs`
- `GET /`
- `GET /api/swagger` (interactive Swagger UI)
- `GET /api/openapi.json` (OpenAPI spec)

Docs are now auto-generated from registered Hono routes (`app.routes`).
Route index is automatic, and OpenAPI request schemas are inferred from route handlers that use `parseBody(..., zodSchema)`.

## Logging
- Do not use `console.log` in app code.
- Repository DB errors are logged centrally via DB proxy wrapper in DI (`withRepositoryDbLogger`).

## Notes
- Keep repository logic focused on persistence + mapping.
- Keep services focused on use-case orchestration.
- Keep route handlers thin (validation + service call + response mapping).
