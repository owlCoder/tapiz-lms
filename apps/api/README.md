# Evident REST API

Backend for **Evident** — an attendance tracking and academic management platform for university courses. Built with [Hono](https://hono.dev/) on Node.js, TypeScript, TypeORM, and PostgreSQL.

---

## Table of Contents

- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [API Reference](#api-reference)
- [Authentication](#authentication)
- [Roles](#roles)
---

## Architecture

The project follows **Clean Architecture** with four distinct layers:

```
Presentation   →  HTTP routes, middleware (Hono)
Application    →  Use-case services (business logic, no framework deps)
Domain         →  Interfaces, models, DTOs (pure TypeScript)
Database       →  TypeORM repositories + raw-SQL query services
Infrastructure →  External adapters (email, DI container)
```

Dependency direction is strictly inward: Presentation → Application → Domain ← Database.

---

## Project Structure

```
src/
├── app.ts                          # Hono app setup, route mounting
├── index.ts                        # Server entry point
├── config/
│   └── database.ts                 # TypeORM DataSource config
├── core/
│   ├── Result.ts                   # Ok/Err result type
│   └── ErrorCode.ts                # Error codes + HTTP status map
├── errors/
│   └── AppError.ts
├── helpers/
│   └── scoresheetHelper.ts         # Formula evaluator (SUM, IF, col refs)
├── types/
│   └── index.ts                    # JwtPayload, UserRole
│
├── Domain/
│   ├── models/                     # TypeORM entity classes
│   ├── ports/                      # External service interfaces (email, report queries)
│   ├── repositories/               # Repository interfaces (I*Repository)
│   │   └── index.ts                # Barrel export
│   ├── services/                   # Use-case interfaces (I*Service)
│   │   └── index.ts                # Barrel export
│   └── dto/
│       ├── auth/                   # LoginResult, RegisterStudentDto, ChangePasswordDto
│       ├── attendance/             # ScanQRDto, ScanResult, AttendanceStats
│       ├── common/                 # AssistantProfileDto, StudentProfileDto, QRGenerateResult
│       ├── subject/                # CreateSubjectDto, SubjectAssistantDto
│       ├── forms/                  # CreateFormDto, FormDetailDto, …
│       ├── reports/                # ReportDataDto, ReportInternalDto
│       └── scoresheet/             # ScoreSheetViewDto
│
├── Application/
│   └── services/                   # Concrete use-case implementations
│
├── Database/
│   ├── repositories/               # TypeORM repository implementations
│   └── query-services/
│       └── AttendanceQueryService.ts  # Raw-SQL aggregation queries
│
├── Infrastructure/
│   ├── email/
│   │   └── HttpEmailService.ts     # External HTTP email adapter
│   └── di/
│       └── container.ts            # Manual DI — wires everything together
│
└── Presentation/
    ├── middleware/
    │   ├── auth.ts                 # JWT authenticate + authorize helpers
    │   ├── errorHandler.ts         # Global error handler + sendError()
    │   └── params.ts               # intParam, intQuery, requireBody, requireIntQuery
    └── routes/                     # One file per domain (createXxxRouter)
```

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 14
- npm ≥ 9

### Docker
```bash
docker run -d --name pg-odp -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=root1234 -e POSTGRES_DB=odp_db -p 5432:5432 -v pg_odp_data:/var/lib/postgresql postgres:latest
```

### Install

```bash
npm install
```

### Development

```bash
cp .env.example .env
# fill in your DB credentials
npm run dev
```

### Production build

```bash
npm run build
npm start
```

### Type-check only

```bash
npm run typecheck
```

---

## Environment Variables

| Variable       | Required | Description                                          |
|----------------|----------|------------------------------------------------------|
| `DB_HOST`      | ✓        | PostgreSQL host                                      |
| `DB_PORT`      |          | PostgreSQL port (default: `5432`)                    |
| `DB_USER`      | ✓        | Database username                                    |
| `DB_PASSWORD`  | ✓        | Database password                                    |
| `DB_NAME`      | ✓        | Database name                                        |
| `DB_SSL`       |          | Set to `true` to enable SSL                          |
| `JWT_SECRET`   | ✓        | Secret for signing JWTs                              |
| `CLIENT_URL`   |          | CORS allowed origin (default: `*`)                   |
| `EMAIL_API_URL`|          | Base URL for the email HTTP service                  |
| `SEED_SECRET`  |          | Secret key required to create the first assistant    |
| `ENV_TYPE`     |          | Set to `DEV` to enable TypeORM query logging         |

---

## Database Setup

Run SQL migration files in order:

```bash
psql -U <user> -d <database> -f sql/01_assistants.sql
psql -U <user> -d <database> -f sql/02_subjects.sql
# ... continue through sql/16_form_responses.sql
psql -U <user> -d <database> -f sql/99_indexes.sql
```

To reset:

```bash
psql -U <user> -d <database> -f sql/00_drop.sql
```

To verify:

```bash
psql -U <user> -d <database> -f sql/999_verify.sql
```

---

## API Reference
Create initial account:
```bash
curl -X POST http://localhost:3001/api/auth/seed-assistant \
  -H "Content-Type: application/json" \
  -d '{"email":"asist@ftn.rs","password":"pass123","firstName":"Ime","lastName":"Prezime","secretKey":"<SEED_SECRET_KEY>"}'
```

All endpoints are prefixed with `/api`. A health check is available at:

```
GET /api/health   →  { status: "ok", ts: "..." }
```

### Quick endpoint map

| Prefix                | Router file              |
|-----------------------|--------------------------|
| `/api/auth`           | `authRoutes.ts`          |
| `/api/attendance`     | `attendanceRoutes.ts`    |
| `/api/sessions`       | `sessionRoutes.ts`       |
| `/api/subjects`       | `subjectRoutes.ts`       |
| `/api/students`       | `studentRoutes.ts`       |
| `/api/assistants`     | `assistantRoutes.ts`     |
| `/api/notifications`  | `notificationRoutes.ts`  |
| `/api/score-sheets`   | `scoreSheetRoutes.ts`    |
| `/api/forms`          | `formRoutes.ts`          |
| `/api/reports`        | `reportRoutes.ts`        |

---

## Authentication

All protected routes require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <jwt>
```

Tokens are issued by `POST /api/auth/login`. If 2FA is enabled, the initial login returns a `requiresTwoFactor: true` flag — call `POST /api/auth/verify-2fa` to receive the actual JWT.

Token refresh: `POST /api/auth/refresh` (requires valid token).

---

## Roles

| Role        | Description                                              |
|-------------|----------------------------------------------------------|
| `assistant` | Manages subjects, sessions, score sheets, and reports    |
| `student`   | Scans QR codes, views own attendance, score sheets, and notifications |