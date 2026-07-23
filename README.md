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

## Ecosystem architecture

LMS is the hub of the Tapiz ecosystem: single source of truth for identity (OAuth/SSO) and entitlements. Other products are spokes — standalone repos/DBs that depend on LMS only at login (SSO token), never at runtime per-request.

```mermaid
flowchart TB
    subgraph Clients
        WEB["apps/web (React SPA)"]
        AND["apps/android (Kotlin/Compose)"]
        ANDA["android-admin (separate repo)"]
        M2M["External systems (Integrations API, API-key auth)"]
    end

    subgraph SDKLayer["packages/sdk"]
        TSSDK["@tapizlabs/sdk (TypeScript, hand-written facade + generated client)"]
        KSDK[":sdk-android (Kotlin, generated from OpenAPI)"]
    end

    subgraph API["apps/api — Hono REST API (Vercel Serverless)"]
        CONTRACTS["Presentation/contracts (36 domains, RouteContract pattern)"]
        ROUTES["Presentation/routes (thin, mountContractRouter passthrough)"]
        SERVICES["Application/services (business rules)"]
        REPOS["Infrastructure/repositories (Drizzle ORM)"]
        TENANCY["Infrastructure/tenancy (TenantContext, getDb(tenant))"]
        OAUTHSVC["OAuthService (LMS = Identity Provider / OAuth2 + PKCE)"]
    end

    subgraph DB["Postgres (Aiven, shared DB)"]
        PUBLIC["public schema (all tenant + core tables)"]
        BILLINGSCHEMA["billing schema (invoices, isolated)"]
    end

    subgraph Cache
        VALKEY["Valkey/Redis (attendance scan cache, rate limits)"]
    end

    subgraph ExternalServices["tapiz-services (utility microservices, x-api-secret auth, own Vercel Root Dirs)"]
        MAIL["mail service (transactional email)"]
        STORAGE["storage service (files, quotas, BYOS)"]
        MAILBOX["mailbox service (IMAP/SMTP relay)"]
        PDF["pdf service (invoice/report PDFs)"]
        EXCEL["excel service (spreadsheet export)"]
    end

    subgraph Spokes["Other ecosystem products (spokes — standalone repos/DBs, LMS-SSO login only)"]
        BOARDS["Tapiz Boards (+ Android)"]
        WHITEBOARD["Tapiz Whiteboard"]
        PLAYGROUND["Tapiz Playground"]
        CLOUDSTATUS["Tapiz Cloud-status (+ Android)"]
        SPECSGEN["Tapiz Specs (deprecated)"]
        PULSE["Tapiz Pulse (Android-only)"]
        SENTINEL["Tapiz Sentinel"]
        VAULT["Tapiz Vault (+ Android)"]
    end

    subgraph Infra["Shared infra / tooling (not standalone products)"]
        DESIGNSYS["tapiz-design-system (@tapizlabs/ui)"]
        IDENTITY["tapiz-identity (@tapizlabs/identity)"]
        APPKIT["tapiz-app-kit (@tapizlabs/app-kit)"]
        TELEMETRY["tapiz-telemetry (@tapizlabs/telemetry)"]
    end

    WEB -->|"HTTPS"| TSSDK
    AND -->|"HTTPS"| KSDK
    ANDA -.->|"same API, different repo"| TSSDK
    M2M -->|"API key"| CONTRACTS

    TSSDK --> API
    KSDK --> API

    CONTRACTS --> ROUTES --> SERVICES --> REPOS
    SERVICES --> TENANCY
    TENANCY --> DB
    REPOS --> PUBLIC
    REPOS --> BILLINGSCHEMA

    SERVICES --> VALKEY
    SERVICES -->|"HTTP + shared secret"| MAIL
    SERVICES -->|"HTTP + shared secret"| STORAGE
    SERVICES -->|"HTTP + shared secret"| MAILBOX
    SERVICES -->|"HTTP + shared secret"| PDF
    SERVICES -->|"HTTP + shared secret"| EXCEL

    OAUTHSVC -.->|"SSO token (plan + entitlements), login-time only"| BOARDS
    OAUTHSVC -.->|"SSO token"| WHITEBOARD
    OAUTHSVC -.->|"SSO token"| PLAYGROUND
    OAUTHSVC -.->|"SSO token"| CLOUDSTATUS
    OAUTHSVC -.->|"SSO token"| SPECSGEN
    OAUTHSVC -.->|"SSO token"| PULSE
    OAUTHSVC -.->|"SSO token"| SENTINEL
    OAUTHSVC -.->|"SSO token"| VAULT

    Spokes -.->|"own DB, own deploy — never a runtime dependency on API"| Infra
```

## Docs

Start with [`MAP.md`](MAP.md) for repo navigation, then the per-workspace `MAP.md`/`CLAUDE.md` it links to.
