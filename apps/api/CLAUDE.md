# tapiz-rest-api Rules

TypeScript Hono REST API with Clean Architecture running on Vercel Serverless.

## Structure

- `src/Presentation`: Hono routes, middleware, OpenAPI, request schemas.
- `src/Domain`: DTOs, models, ports, repository/service interfaces, domain utils.
- `src/Application`: service implementations and orchestration.
- `src/Infrastructure`: db, repositories, cache, config, logging, DI, external adapters.

## Rules

- Route validates `params`, `query`, and `body` with Zod, then calls service.
- Route must not contain business logic, SQL/ORM details, or complex branching.
- Service owns authorization, ownership, plan limits, state transitions, and orchestration.
- Repository owns persistence and must not know HTTP/status/response details.
- Keep DTO, schema, service interface, implementation, repository, and route aligned.
- Do not return raw database rows when DTO mapping exists or public API expects DTO.
- Prefer named repository methods over duplicated query logic.
- For bulk operations, prefer bulk repository/service methods and clear transaction behavior.
- No `any` for request payloads. Use `z.infer<typeof schema>` or named DTO.
- Do not change status codes or response shape without checking UI consumers.

Checks:

```bash
npm run typecheck
npm run build
```
