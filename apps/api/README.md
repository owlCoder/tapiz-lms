# Tapiz (REST API)

Backend servis za Tapiz platformu. Pokriva autentikaciju, prisustva, predmete, sesije, score sheets, forme, materijale, notifikacije i administraciju.

## Prerequisites
- Node.js 20+
- PostgreSQL
- Valkey/Redis

## Quick start
```bash
npm install
cp .env.example .env
npm run dev
```

API je podrazumevano dostupan na `http://localhost:3001`.

## Scripts
```bash
npm run dev        # local development
npm run typecheck  # TypeScript check (no emit)
npm run build      # compile + alias rewrite
npm start          # run compiled app
```

## Environment
Popuni `.env` na osnovu `.env.example`.
Minimalno obavezno:
- `JWT_SECRET`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `VALKEY_URL`

Opcionalno:
- `API_VERSION` (ako nije setovan, koristi se package version)
- `CACHE_PREFIX` (default je `tapiz:<NODE_ENV>`)

## API docs
- `GET /api/docs` (pregled ruta + status + verzija)
- `GET /api/swagger` (Swagger UI)
- `GET /api/openapi.json` (OpenAPI dokument)

OpenAPI se generiše automatski iz registrovanih ruta, a request body generiše se izvlače iz `parseBody(..., zodSchema)` gde je dostupno.

## Arhitektura
- `src/Presentation`: route handlers, middleware, input validacija
- `src/Application`: use-case logika
- `src/Domain`: modeli, interfejsi, DTO
- `src/Infrastructure`: repo implementacije, DI, cache, logging, integracije
- `src/shared`: zajednicke pomocne komponente

## Konvencije
- Interni importi idu preko aliasa (`@Domain`, `@Application`, `@Infrastructure`, `@Presentation`, `@shared`, `@/*`).
- `console.*` se ne koristi direktno u kodu.
- Repo sloj centralno loguje DB greške.
