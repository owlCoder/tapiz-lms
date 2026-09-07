# Backup, restore and VPS cutover runbook (plan only — nothing here has been executed)

**This entire document describes a future, separately-approved production
cutover. No step below has been run. Nothing in this repository connects to
the AD Sistem production database or the Aiven dev database automatically.**
Do not run any step here without Danijel's explicit approval at cutover time,
and never against AD Sistem production or Aiven dev outside that approved
window. `pg-tapiz-dev` (Aiven) stays a read-only reference for schema/data
comparison only — its existing safety guards (`drizzle.config.ts`'s
production-host refusal, the seed script's `checkSeedTarget` guard) must not
be weakened to make this runbook more convenient to run.

This expands README.md's "Production migration order" into two explicit
passes — a **staging/compatibility test** (first production dump, disposable,
never DNS-facing) and a **final cutover** (second production dump, taken after
a write-freeze, the one that actually goes live) — because collapsing these
into one pass risks either testing against stale data or, worse, treating a
same-day rehearsal dump as if it were safe to point real traffic at.

## Why two passes, not one

A single dump-and-restore conflates two different goals: (a) proving the VPS
stack, schema, and app version actually work against real production data
shape/volume, and (b) minimizing the data-loss window during the real
cutover. Testing (a) requires zero write-freeze — production keeps running
normally while the VPS is validated in isolation. Achieving (b) requires a
write-freeze immediately before the dump that becomes authoritative, so no
committed write is lost between the dump and DNS pointing at the new host.
Doing only one dump means either testing runs stale (if taken early) or
production sits frozen for the entire multi-hour validation pass (if taken
late) — neither is acceptable. Two passes decouple validation time from
freeze time.

## Pass 1 — staging/compatibility test (no write-freeze, disposable result)

**Goal**: prove the Drizzle schema, the VPS Compose stack, and the current API
version actually work against a real copy of production data and volume — not
synthetic seed data. **This pass's restored database is never treated as
production-equivalent for a real go-live** — it exists only to be thrown away
after validation, and is superseded entirely by Pass 2's final dump before any
DNS change.

1. Take a logical `pg_dump` of the AD Sistem production PostgreSQL's `public`
   and `billing` schemas (the `cron` schema is provider-specific `pg_cron`
   config, intentionally not carried over — see `apps/api/CLAUDE.md`'s
   "Migrations / prod schema state" section). Production keeps running and
   accepting writes throughout this step — a logical dump is a
   point-in-time, non-blocking read.
2. Store the dump encrypted, off-host from both the source and the VPS being
   tested (this is a validation artifact, but it still contains real student
   PII and must be handled with the same care as any production backup — no
   copying it into a repository, no leaving it unencrypted on a laptop disk).
3. Provision an **isolated VPS staging environment** — same Compose topology
   as intended for production (burst mode, per `docker-compose.yml`), but on
   throwaway infrastructure with no public DNS pointing at it and no
   production secrets copied in (use freshly generated JWT/OAuth/CRON
   secrets for this pass, not the real ones — this environment must never be
   capable of validating a real production session token).
4. Restore the dump into this staging environment's PostgreSQL. Verify:
   schema/table counts match production, row counts for identity/attendance/
   grades/knowledge tables are within expected range, constraints and
   sequences restored correctly (sequence values matter — a sequence reset to
   1 after restore would collide with existing IDs the moment the app tries
   to insert).
5. **Hard-block every external side-effect before starting the app against
   this restored data** — this staging pass must never send a real email,
   fire a real scheduled cron side-effect, touch billing/license state that
   could reach a real payment provider, or write to any real external
   service. Concretely, before starting the API against the restored
   staging database:
   - Point `MAIL_SERVICE_URL` at nothing reachable, or a local stub that
     accepts requests and logs them without sending (do not point it at the
     real mail service — a restored production dataset contains real student/
     assistant email addresses).
   - Do not set real `BILLING_SELLER_*`/payment-provider credentials in this
     environment's `.env` — leave them unset or pointed at sandbox/test-mode
     credentials only, so any billing code path fails closed or hits a
     sandbox, never a real provider.
   - Set `CRON_SECRET` to a value only this staging environment's cron caller
     (GitHub Actions, pointed at this staging host for the duration of the
     test) knows, and do not let anything trigger this staging environment's
     cron routes with side effects beyond its own isolated database —
     digest/reminder/dunning jobs must not be allowed to actually deliver mail
     (covered by the `MAIL_SERVICE_URL` block above, but verify the specific
     job's code path doesn't have a second delivery mechanism).
   - Leave `STORAGE_SERVICE_URL`/`PDF_SERVICE_URL`/`EXCEL_SERVICE_URL` either
     unset or pointed at throwaway/local stubs — a restored production
     dataset's document/material rows may reference real storage object
     keys; this staging pass must not assume it can fetch or mutate real
     stored files.
6. Start the staging API against the restored, side-effect-blocked
   environment. Run: health checks, login/refresh for a handful of restored
   real (but not personally exercised in a way that changes state)
   accounts, WebAuthn registration/assertion flow, QR attendance scan flow
   against a synthetic new session (not restored historical session data),
   quiz submit/flush, and the full k6 burst harness from
   `loadtest/README.md` against this real-data-shaped database — this is the
   first time the burst numbers in `GENERAL-API-AUDIT.md`'s "Third pass" get
   re-validated against production-scale data volume rather than a 500-row
   synthetic seed, which may change query plans/index effectiveness in ways
   a small seed cannot reveal.
7. Record findings: does the schema restore cleanly, does the app start and
   pass health checks, do query latencies hold up at real data volume, does
   the burst test's connection-budget and CPU-ceiling analysis from Phase 5
   still apply. **This pass's outcome is a go/no-go signal for cutover
   readiness, not a data source for anything downstream** — its restored
   database and secrets are destroyed after validation, never promoted.
8. Tear down the staging environment's database (or at minimum its
   restored data) once validation is recorded, exactly like every other
   disposable local Docker Postgres this project has used — do not leave a
   long-lived copy of real production data sitting on throwaway
   infrastructure indefinitely.

## Pass 2 — final maintenance-window dump (the one that actually cuts over)

**Only starts after Pass 1 has produced a clear go decision.** This is the
dump that becomes the new production database — everything before this point
in Pass 2 is preparation, not yet a point of no return.

1. Announce the maintenance window to users ahead of time (product/business
   decision on exact timing and messaging — escalate to Danijel, not decided
   here).
2. At the start of the window, stop the old (Vercel) API from accepting new
   writes — the exact mechanism (maintenance page, feature-flag, DNS-level
   block) is a deployment decision for that day, not fixed here.
3. Flush every in-memory/Valkey-buffered write path before dumping: `POST
   /api/attendance/flush` and `POST /api/knowledge/flush` (both
   `CRON_SECRET`-protected, per README.md's existing migration order) — a
   dump taken before these flush would silently drop buffered attendance/quiz
   state that only exists in Valkey at that moment.
4. Take the **second, final** logical PostgreSQL dump (`public` + `billing`
   schemas, same scope as Pass 1) now that writes are frozen. This dump — not
   Pass 1's — is the one that gets restored into the real production VPS
   database.
5. Export the Aiven Valkey state (same freeze window, after the flush in
   step 3) — assistant locks and any remaining pending buffer state are
   long-lived and must not silently disappear during the cutover, per
   `ARCHITECTURE.md`'s existing "Backup, restore-test and observability"
   section. This is the same external Aiven Valkey instance the old Vercel
   API already points at — there is no VPS-local Valkey to export from or
   into (see ARCHITECTURE.md's "Seasonal dual-runtime model"); this step
   exists to capture Valkey's own state at the freeze point, not to move it
   between two Valkey instances.
6. Both artifacts (PostgreSQL dump + Valkey export) must be encrypted and
   copied off-host immediately — never treat the working directory they were
   generated into as the backup itself.
7. **This second dump overwrites Pass 1's staging copy as the reference
   artifact** — Pass 1's dump and its staging environment have already served
   their purpose (schema/compatibility validation) and are not touched again;
   they are not merged with or reconciled against Pass 2's dump.

## Restore, validate, smoke test (real production VPS, still pre-DNS)

1. Restore Pass 2's dump into the real production VPS's private PostgreSQL
   container (the one that will actually serve `api.tapiz.site` after DNS
   moves) — not the staging environment from Pass 1, which is separate
   infrastructure and is torn down by this point.
2. Confirm the real production VPS's `.env` points `VALKEY_URL` at the same
   external Aiven Valkey instance the old Vercel API already used — there is
   no separate VPS-local Valkey to restore the export into. The exported
   Valkey state from step 5 above is a backup artifact of that shared
   instance's state at freeze time, kept for disaster recovery, not
   something normally replayed back into a live Aiven Valkey during a
   routine cutover.
3. Verify: schema/table counts, row counts for identity/attendance/grades/
   knowledge/billing tables, constraints, and **sequence values specifically**
   (a sequence pointing below the max existing ID is the single most common
   silent-corruption failure mode of a logical restore — verify with
   `SELECT setval(...)` reconciliation against `MAX(id)` for every
   sequence-backed table before trusting the restore).
4. Populate this VPS's real `.env` with production secrets: **JWT, JWT
   refresh, OAuth client secrets, and WebAuthn RP config must be copied
   verbatim from current production** — rotating any of them at this step
   logs out every existing session and breaks every OAuth client mid-flight;
   rotate deliberately, later, as a separate, explicitly-scoped change, never
   bundled into the cutover itself.
5. Start the real production VPS stack against this restored data, on a
   temporary hostname (not yet `api.tapiz.site`). Unlike Pass 1's staging
   environment, this environment's external services (mail, storage, PDF/
   Excel, billing) point at the **real** service endpoints — this is
   deliberately not side-effect-blocked, because it is about to become
   production and needs its real integrations working, not stubbed. This is
   also the reason Pass 1 exists as a separate, side-effect-blocked
   environment — the risky "does bulk mail/billing accidentally fire" concern
   is resolved during Pass 1's validation, on throwaway secrets, not tested
   for the first time here under real credentials.
6. Full smoke test against the temporary hostname: health, login/refresh,
   WebAuthn registration + assertion, QR attendance scan, quiz submit +
   flush, file/document access, every SSO/OAuth callback, and the specific
   digest/reminder/billing cron routes — verify each fires correctly exactly
   once when manually triggered via the same `CRON_SECRET`-protected routes
   GitHub Actions calls (see `CRONS.md`), not zero times and not duplicated;
   GitHub Actions remains the sole cadence source across this cutover, so
   this step only confirms the new VPS host answers those routes correctly
   once GitHub Actions is repointed at it (see `SEASONAL-RUNTIME-SWITCHING.md`).

## DNS cutover and rollback window

1. Lower the DNS TTL for `api.tapiz.site` ahead of the cutover window (this
   is a preparatory step that can happen well before the actual cutover, to
   shrink the propagation delay when the real change happens).
2. Point `api.tapiz.site` at the new VPS host. Verify public TLS terminates
   correctly through Caddy, CORS origins resolve correctly for the real
   `CLIENT_URL`, and WebAuthn's RP ID/origins match the real production
   domain (a mismatch here silently breaks passkey login for every user, not
   just new registrations).
3. Monitor error rates, PgBouncer pool/waiter state (see ARCHITECTURE.md's
   "Connection budget" section for what to watch and why), per-lane CPU,
   memory, disk, and GitHub Actions cron job success/failure continuously
   through the rollback window, not just once dust settles.
4. **Keep the AD Sistem production database intact and write-blocked for the
   full rollback window** — do not decommission, drop, or reuse it until the
   new VPS has been observed stable through at least one full cadence cycle
   of every scheduled job (attendance flush, quiz flush, both digests,
   invoice dunning, license-expiry reminders, retention, billing usage
   snapshots, storage-quota alerts — see `CRONS.md` for the full cadence
   list).
5. **Rollback procedure** if a critical problem surfaces during the window:
   point DNS back at the old Vercel deployment (which was never decommissioned
   or write-enabled-disabled beyond the maintenance-window pause), re-enable
   writes there, and treat any writes that landed on the new VPS during the
   failed cutover attempt as data that must be manually reconciled back
   before the next attempt — this reconciliation step has no automation in
   this repository and must be planned for explicitly if rollback is ever
   actually invoked, not assumed to be a clean revert.
6. Take an encrypted, off-host backup of the new VPS's PostgreSQL data and
   the shared Aiven Valkey state before decommissioning anything from the
   old environment — the rollback window's safety depends on the old
   environment still existing, not on the new backup alone.

## What this runbook explicitly does not cover

- Real off-host encrypted backup *automation* (a scheduled, unattended backup
  job) — this runbook describes the manual dump/restore/verify procedure;
  wiring it to run automatically and alert on failure is a separate VPS
  operational task, tracked as a gap in `ARCHITECTURE.md`'s "Backup,
  restore-test and observability" section.
- The exact choice of encryption tool/off-host storage target for backup
  artifacts — a deployment decision for whoever provisions the real VPS, not
  fixed here.
- Vercel/serverless code removal — out of scope entirely. Vercel is a
  permanent seasonal runtime, not a one-time cutover path with an eventual
  cleanup — see `SEASONAL-RUNTIME-SWITCHING.md`.
