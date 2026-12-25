# Seasonal runtime switching (VPS ⇄ Vercel)

**This file replaces `SERVERLESS-REVERSION.md`.** That file's framing assumed
the VPS would eventually become the sole permanent production target, with the
Vercel serverless path retired once cutover succeeded ("post-cutover cleanup
plan"). That assumption is now retired: **both runtimes are permanent**. VPS is
authoritative during the active semester; Vercel is authoritative during
low-traffic periods, when the VPS can be fully shut down. **Both talk to the
same Aiven MySQL database and the same Aiven Valkey**, so switching only moves
API traffic and write authority; nothing is replicated, dumped or restored.
Switching between them is a recurring seasonal operation with a documented
procedure in each direction, not a one-way migration with an eventual cleanup
step.

The two directional procedures are their own documents:

- [RUNBOOK-SEASON-START.md](RUNBOOK-SEASON-START.md) — Vercel →
  VPS. Run at the start of the active semester.
- [RUNBOOK-SEASON-END.md](RUNBOOK-SEASON-END.md) — VPS → Vercel.
  Run at the end of the active semester.

Both are manual procedures. Neither is automated, and neither has been
executed as part of any task in this repository — see each runbook's own
header.

## Code properties that must survive both targets (still valid, unchanged)

The technical reason both runtimes must keep working is unchanged from the
original document — this section's content survives the reframing intact:

- Atomic Valkey Lua scan/dedup logic and bounded batch flushes.
- Idempotent cron endpoints protected by `CRON_SECRET`.
- Database timeouts, short transactions and indexed hot paths.
- No reliance on process memory or an interval as the only durable scheduler
  — GitHub Actions is the cross-season scheduler of record (see
  `CRONS.md`/`ARCHITECTURE.md`'s "Schedulers and GitHub Actions").
- The server entrypoint's graceful shutdown remains harmless on Vercel and is
  required on a VPS.
- `DISABLE_BACKGROUND_WORKERS` (read in `src/index.ts`) stays a plain
  env-gated boolean check, orthogonal to `RUNTIME_KIND`/`ACTIVE_WRITE_RUNTIME`
  — see `shared/config.ts`'s `shouldStartBackgroundWorkers()`. Both flags must
  independently allow workers for them to start; neither one implies the
  other.
- The same Hono app and business logic run on both runtimes. There is no
  forked implementation — `apps/api/api/index.ts` (Vercel bridge) and
  `apps/api/src/index.ts` (standalone server) both import the same `app.ts`.

## Runtime ownership is enforced in code, not just by convention

Unlike the original one-way-migration framing, this is now a standing
production concern every season, not a single event: **exactly one runtime
must be write-authoritative at any time.** Because both runtimes share one
database and one Valkey, a second writer would race on the same rows, not on a
separate copy. This is enforced by
`apps/api/src/presentation/middleware/runtimeOwnershipGate.ts` (`RUNTIME_KIND`/
`ACTIVE_WRITE_RUNTIME` env vars, deny-by-default standby, `RUNTIME_STANDBY`
503) plus `cutoverFreezeGate.ts` (`CUTOVER_WRITE_FREEZE`, used only during an
active cutover, `CUTOVER_FREEZE` 503). See `ARCHITECTURE.md`'s "Seasonal
dual-runtime model" section for the full design rationale, and Part 11 of the
implementation plan (or the two gate files' own code comments) for the
fail-closed semantics.

## Shared Aiven MySQL and Valkey

Both runtimes use the same Aiven MySQL service (`DB_*`, `DB_SSL=true`,
`DB_SSL_CA`). Schema changes (`npm run db:migrate`) are a separate, approved step
done before either runtime needs them; keep both runtimes' code compatible with
the one schema. Their connection pools share the plan's `max_connections` (budget:
`ARCHITECTURE.md`).

Both runtimes point at the same external Aiven Valkey instance
(`VALKEY_URL=rediss://...`). VPS no longer runs a local Valkey container in
production. This removes the cross-runtime state-sharing question the
original one-way-migration plan never had to answer: there is one Valkey, and
the ownership gate is what prevents the non-authoritative runtime from writing
pending state into it.

## Production activation preconditions (not satisfied by local `dev` work)

This repository's `dev` checkout has no production, Aiven, or OVH access. The
following are real preconditions to an actual season-start cutover — they are
documented as gates in the runbooks, not steps any local task can execute or
claim to have satisfied:

- `LMS_API_BASE_URL` GitHub variable actually set, and every scheduled
  workflow confirmed to have run successfully against it at least once,
  before a real VPS cutover is attempted.
- The VPS egress IP is in the Aiven MySQL and Valkey allowed-IP lists, and the
  VPS can open TLS connections to both with the service CA.
- A stable VPS API hostname with valid TLS provisioned (DNS/certificate work,
  entirely manual, outside any code task).
- The real OVH load test passed — see `loadtest/README.md`'s distinction
  between a local constrained simulation and real hardware validation.

## What this document does not do

It does not describe removing the Vercel serverless path, `apps/api/vercel.json`,
`@vercel/functions`, the `waitUntil` adapter, or the GitHub Actions cron
workflows at any point. Those are permanent, first-class parts of the
architecture, exercised every low-traffic season — not a rollback path kept
around only until a one-time cutover is proven.
