# Implementation plan: Institution API version/deprecation center + Data Quality Exception Center

Status: MVP implemented; notification delivery and generated-client regeneration remain follow-up work  
Scope: `tapiz-lms/apps/api`, `tapiz-lms/apps/web`, contract/OpenAPI/SDK generation  
Date: 2026-08-09

## 1. Product boundary

### A. Institution API version/deprecation center

This is a lifecycle/control-plane feature around the existing pull-only
`/integrations/v1` API. It does not change the existing grades/students payloads,
does not add webhooks, and does not introduce automatic runtime version
routing. It lets super-admins publish API versions and changes, while
faculty-manager/integration users can see the lifecycle relevant to their API
keys and subscribe to notifications.

MVP:

- version catalogue: version, status (`current`, `deprecated`, `sunset`),
  release/deprecation/sunset dates, migration URL and notes;
- change records: affected path/field, breaking flag, summary and migration
  guidance;
- API-key/institution-scoped subscription preferences;
- notification dispatch (in-app/email worker) is phase 2, after the preference
  and changelog contracts are proven in production;
- read-only public/integrator changelog endpoint with no tenant data.

Out of scope: automatic code migration, arbitrary external webhook delivery,
SCIM, new integration data endpoints, and provider-specific billing.

### B. Data Quality Exception Center

This is an institution-scoped diagnostic and remediation queue. A scan reports
deterministic data-quality exceptions; it never silently changes students,
grades, attendance, subjects or institutional ownership.

MVP checks:

- duplicate active student email within an institution;
- duplicate student index number within the same faculty/program/year scope;
- inconsistent student `universityId`/`facultyId` ownership;
- inconsistent subject/faculty/university ownership;
- malformed API-key binding (both or neither university/faculty binding);
- stale/orphan metadata references that can be proven from relational data.

Each finding has a stable fingerprint, severity, entity reference, first/last
seen timestamps and lifecycle (`open`, `acknowledged`, `resolved`, `ignored`).
Resolution is explicit, permission-checked and audited; automatic repair is
not part of the MVP.

## 2. Architecture and data model

Use existing contract-first routing, service/repository separation, Drizzle
schemas/migrations, `respond()` response validation and existing audit/activity
patterns.

Suggested tables:

- `api_contract_versions`: slug, version, status, release/deprecation/sunset
  dates, migration URL, notes, actor and timestamps;
- `api_contract_changes`: version id, path/field, change type, breaking flag,
  summary and migration notes;
- `api_change_subscriptions`: API key/institution binding, channel, active flag,
  actor and timestamps;
- `data_quality_runs`: institution scope, initiator, status, started/finished
  timestamps and summary counters;
- `data_quality_exceptions`: run id, check code, entity type/id, fingerprint,
  severity, details, status, assignee/resolution fields and timestamps.

Fingerprint uniqueness must prevent duplicate open findings across repeated
scans. Findings from a later scan update `lastSeenAt`; missing findings are not
auto-resolved without an explicit policy decision.

## 3. API contract surface

### API lifecycle contracts

Admin write contracts and scoped manager/admin read contracts under
`/api/api-contract-versions`:

- `GET /api-contract-versions`
- `POST /api-contract-versions`
- `GET /api-contract-versions/:id`
- `PATCH /api-contract-versions/:id`
- `POST /api-contract-versions/:id/changes`
- `GET /api-contract-versions/:id/changes`

Integration-facing read contract:

- `GET /integrations/v1/meta/changelog`

Subscription contracts, scoped to the API-key owner/binding:

- `GET /api-key-subscriptions`
- `PUT /api-key-subscriptions`

Do not expose key hashes, internal actor ids or other institutions' records.

### Data quality contracts

Faculty-manager/super-admin contracts under `/api/data-quality`:

- `POST /data-quality/runs` — start an idempotent scoped scan;
- `GET /data-quality/runs` — paginated run history;
- `GET /data-quality/exceptions` — filter by status, severity, check and entity;
- `GET /data-quality/exceptions/:id`;
- `PATCH /data-quality/exceptions/:id` — acknowledge, resolve or ignore with a
  resolution note;
- `POST /data-quality/exceptions/:id/reopen`.

All handlers must enforce the same faculty-manager/super-admin scope rules as
API-key and institution administration. Every success response has a contract
schema and every mutation creates an audit event.

## 4. Web surfaces

- Add an admin API lifecycle page beside existing API-key management. Include
  version timeline, change detail, affected key scope and subscription controls.
- Add a Data Quality page under admin/faculty-manager. Include run button,
  summary counters, filterable exception table, detail drawer and explicit
  resolution confirmation.
- Use the SDK facade; no raw `fetch`/`axios` from pages. Add all five locales,
  loading/empty/error states and permission-aware actions.

## 5. Delivery phases

1. Schemas, migrations, domain types, repositories and services.
2. Contract manifests, routes, OpenAPI generation and TypeScript SDK facades.
3. API lifecycle admin/integrator endpoints and subscription preferences.
4. Data-quality check registry, scan orchestration and exception lifecycle.
5. Web admin pages and localization.
6. Regenerate contracts/SDK, run checks, add notification dispatch, then review
   authorization and query plans before release.

## 6. Acceptance criteria

- Existing `/integrations/v1/grades`, `/grades/export` and `/students` behavior
  is unchanged.
- A super-admin can publish/deprecate a version and change; a scoped manager
  cannot read or mutate another institution's private subscription/configuration.
- Changelog output contains only public contract metadata and never tenant data,
  key hashes, secrets or internal exception text.
- Re-running the same data-quality scan does not duplicate open exceptions.
- A manager can acknowledge/resolve/ignore only findings in their scope; every
  change is visible in audit logs.
- A scan failure produces a failed run with a safe error code and leaves prior
  findings intact.
- Contract/OpenAPI drift checks pass and all five locales are complete. The
  generated TypeScript SDK must be regenerated in an environment with Java/OpenAPI
  Generator available; the current repository includes a typed SDK facade until
  that regeneration is run.

## 7. QA matrix

- Unit: version transition rules, date validation, fingerprint generation,
  check predicates, scope guards and status transitions.
- Repository/integration: migrations, unique constraints, pagination, repeated
  scans, transaction boundaries and institution isolation.
- Contract: success/error envelopes, role/security metadata, public changelog
  redaction and generated TypeScript client drift.
- Web: page permissions, filters, empty/loading/error states, confirmation
  flows, subscription preferences and all locales.
- E2E: publish a deprecation; view it as an integrator; run a scan; resolve a
  finding; verify another institution cannot access it.
- Security: no key hashes/secrets/internal SQL or exception stack traces in any
  response; ID probing returns safe not-found behavior where appropriate.
- Performance: scans are bounded/paginated, use indexed predicates, never run
  unbounded per-row queries, and do not block normal LMS requests.

## 8. Rollout and review checklist

- Ship migrations backward-compatible and feature-gate UI/actions.
- Run scans read-only first; do not introduce automatic repair in this release.
- Verify generated OpenAPI/SDK diffs are limited to intended contracts.
- Review tenancy, authorization, audit events, indexes and query plans.
- Define a rollback as disabling feature gates and leaving diagnostic tables in
  place; never delete findings during rollback.

## 9. Current implementation notes

- The API lifecycle and data-quality MVP is implemented in the API, web app,
  SDK facade, OpenAPI document and migration listed above.
- Subscription preferences are persisted and audited; notification delivery is
  intentionally not wired to a worker yet. Add that dispatch path only after
  delivery retries, unsubscribe handling and email/in-app observability are
  specified.
- `apps/api/openapi/openapi.json` and both generated SDK outputs now contain the
  new contracts. Generation was verified with the repository's OpenAPI
  Generator; the drift check will become clean once these generated changes are
  included in the commit.
- The scan uses bounded SQL checks, but finding upserts are currently one row at
  a time and the scan is synchronous. Before enabling very large institutions,
  add batched upserts/background execution and verify PostgreSQL query plans.
- The migration must be applied and verified against PostgreSQL before release;
  the current QA run covered typecheck, unit/contract tests and builds, not a
  live production migration.
