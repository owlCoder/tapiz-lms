# Runbook: season end (VPS → Vercel)

**MANUAL PROCEDURE — NEVER AUTOMATED, NEVER EXECUTED AS PART OF THIS TASK.**
This document describes the steps a real, separately-approved seasonal switch
would take. Writing it down is not authorization to run it. See
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) for the model.

Both runtimes use the same Aiven MySQL and Aiven Valkey, so **no data moves**
(no replication barrier, sequence sync or subscription teardown): the switch only
changes which runtime serves traffic and holds write authority.

## Preconditions (must all hold before starting)

- The Vercel API deploy is healthy and reachable, and its env is prepared: same
  `JWT_SECRET`/`JWT_REFRESH_SECRET`/OAuth/WebAuthn/`CRON_SECRET` as the VPS
  (rotating at switch time logs out every session), the same `DB_*`/`DB_SSL_CA`
  and `VALKEY_URL` (shared Aiven services).
- Aiven MySQL is reachable from Vercel, and Vercel's pools plus the standby VPS
  pools fit under the plan's `max_connections` (verify on the Aiven plan).
- A recent Aiven backup exists (`BACKUP-RESTORE-RUNBOOK.md`). Any schema migration
  is already applied and compatible with both runtimes' code.

## Procedure

**This procedure guarantees a zero-writer window during the ownership handoff,
never a dual-writer window.** A brief period where neither runtime accepts writes
is safe and expected; a period where both do is not and must never happen, because
both would write the same MySQL rows and the same Valkey buffers — see step 5.

1. Set `CUTOVER_WRITE_FREEZE=true` on the VPS across all API lanes (config change
   + restart of `auth-api-1`, `auth-api-2`, `scan-api`, `general-api`). Restart the
   `worker` last, or keep it running as long as possible, so its in-flight flush
   isn't cut mid-cycle. New mutations now return 503 `CUTOVER_FREEZE`; the flush
   routes remain callable via `CRON_SECRET`.
2. Each restarting lane's graceful shutdown runs `drainBackgroundTasks()`
   automatically (`src/index.ts`'s SIGTERM/SIGINT handler); the operational step is
   "restart the lanes", which triggers it.
3. Call `POST /api/attendance/flush` and `POST /api/knowledge/flush` (via
   `CRON_SECRET`) to drain the worker's pending buffers into MySQL, and verify the
   Valkey queues/counters are drained.
4. Critical data spot-check on MySQL: latest timestamps and counts for users,
   `refresh_tokens`, subjects, sessions, attendances look current. (Same database
   for both runtimes, so there is nothing to compare between copies.)
5. **Zero-writer handoff, in this exact order — never reversed, never overlapped:**
   1. VPS remains frozen (`CUTOVER_WRITE_FREEZE=true`, still
      `ACTIVE_WRITE_RUNTIME=vps`).
   2. Change VPS's `ACTIVE_WRITE_RUNTIME=serverless` (VPS's own `RUNTIME_KIND=vps`
      now mismatches, so it becomes standby). Restart the VPS lanes. **Confirm** a
      VPS mutation attempt returns 503 `RUNTIME_STANDBY` — not `CUTOVER_FREEZE` —
      proving VPS is demoted by ownership, not merely frozen.
   3. Only now set Vercel's `ACTIVE_WRITE_RUNTIME=serverless` and
      `CUTOVER_WRITE_FREEZE=false`, and redeploy.
   4. Confirm a real write succeeds against Vercel.

   Between steps 2 and 3 **neither** runtime accepts writes. This is safe and
   expected. If step 2's confirmation fails, STOP and do not proceed to step 3.
6. Set the GitHub repository variable `LMS_API_BASE_URL` to
   `https://tapiz-api-prod.vercel.app` (the canonical serverless production API —
   confirm this deployment actually exists before relying on it). Set the web
   deployment's `VITE_TAPIZ_REST_API_URL` to the same URL and redeploy web. Update
   any spoke-product OAuth client configuration (`OAUTH_CLIENTS`, redirect URLs)
   that points at LMS's base URL.
7. Run a full browser end-to-end smoke test against the redeployed web app.
8. Confirm a GitHub Actions scheduled workflow actually hits the Vercel endpoint
   (check a real run, not just the variable value).
9. Only after all of the above: the VPS may be stopped/shut down.

Vercel is now the authoritative production write-runtime for the low-traffic
period.
