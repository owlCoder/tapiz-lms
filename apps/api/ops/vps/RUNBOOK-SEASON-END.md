# Runbook: season end (VPS → Aiven/serverless)

**MANUAL PROCEDURE — NEVER AUTOMATED, NEVER EXECUTED AS PART OF THIS TASK.**
This document describes the steps a real, separately-approved seasonal cutover
would take. Writing it down is not authorization to run it. See
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) for the
background model this implements.

## Preconditions (must all hold before starting)

- Vercel API deploy is healthy and reachable; Aiven production PostgreSQL is
  reachable.
- Schema parity between VPS and Aiven is currently passing
  (`replication/schema-parity.mjs`).
- Replication is healthy and the replication slot is healthy (not
  invalidated) — `replication/replication-status.mjs`.
- Vercel's env is prepared: same `JWT_SECRET`/`JWT_REFRESH_SECRET` as VPS
  (rotating either at cutover time logs out every session), same Valkey
  endpoint (shared Aiven Valkey — no change needed here since both runtimes
  already point at it).

## Procedure

**This procedure is structured to guarantee a zero-writer window during the
ownership handoff, never a dual-writer window.** A brief period where neither
runtime accepts writes is safe and expected; a period where both do is not and
must never happen — see step 9 in particular.

1. Set `CUTOVER_WRITE_FREEZE=true` on the VPS across all API lanes (config
   change + restart of `auth-api-1`, `auth-api-2`, `scan-api`, `general-api`).
   Restart the `worker` process last, or keep it running as long as possible,
   so its in-flight interval flush isn't cut mid-cycle. New mutations on these
   lanes now return 503 `CUTOVER_FREEZE`; the flush routes remain callable via
   `CRON_SECRET`.
2. Each restarting API lane's graceful shutdown path runs `drainBackgroundTasks()`
   automatically (see `src/index.ts`'s SIGTERM/SIGINT handler) — this is the
   point where that function actually executes. It is not an operator-invoked
   command; the operational step here is "restart the lanes," which triggers
   it.
3. Explicitly call `POST /api/attendance/flush` and `POST /api/knowledge/flush`
   (via `CRON_SECRET`) to drain the `worker`'s pending buffers.
4. Capture a WAL barrier on VPS PostgreSQL (`pg_current_wal_lsn()`), then run
   `replication/wait-for-barrier.mjs` against the Aiven subscriber. It must
   prove the barrier LSN was **applied** on the subscriber
   (`pg_stat_subscription`'s applied/replay position), not merely received —
   a received-but-not-yet-applied WAL segment is not safe to promote against.
   **ABORT on timeout. Do not proceed if the barrier is not confirmed applied.**
5. Run `replication/schema-parity.mjs` once more.
6. Run `replication/sync-sequences.mjs` — validated against both source and
   target `MAX(id)`, not just target.
7. Critical data checks: users, refresh_tokens, subjects, sessions,
   attendances, latest timestamps/counts match between VPS and Aiven.
8. Controlled replication subscription teardown on the Aiven side, and
   replication slot cleanup on VPS — confirm no orphaned slot remains
   (`SELECT * FROM pg_replication_slots` empty).
9. **Zero-writer handoff, in this exact order — never reversed, never
   overlapped:**
   1. VPS remains frozen (`CUTOVER_WRITE_FREEZE=true`, still
      `ACTIVE_WRITE_RUNTIME=vps`).
   2. Change VPS's `ACTIVE_WRITE_RUNTIME=serverless` (VPS's own
      `RUNTIME_KIND=vps` now mismatches, so it becomes standby under the
      ownership gate). Restart VPS lanes. **Confirm** a VPS mutation attempt
      now returns 503 `RUNTIME_STANDBY` — not `CUTOVER_FREEZE` — proving VPS
      is fully demoted by ownership, not merely still frozen.
   3. Only now change Vercel's `ACTIVE_WRITE_RUNTIME=serverless` and
      `CUTOVER_WRITE_FREEZE=false`, and redeploy.
   4. Confirm a real write succeeds against Vercel.

   There is an intentional brief window between steps 2 and 3 where **neither**
   runtime accepts writes. This is safe and expected. There must never be a
   window where **both** accept writes — if step 2's confirmation fails, STOP
   and do not proceed to step 3.
10. Set the GitHub repository variable `LMS_API_BASE_URL` to
    `https://tapiz-api-prod.vercel.app` (the canonical serverless production
    API — confirm this deployment actually exists before relying on it; do
    not assume it from this document alone). Set the web deployment's
    `VITE_TAPIZ_REST_API_URL` to the same URL. Redeploy web. Update any
    spoke-product OAuth client configuration that points at LMS's base URL —
    see [replication/INBOUND-CALLBACK-AUDIT.md](replication/INBOUND-CALLBACK-AUDIT.md).
11. Run a full browser end-to-end smoke test against the redeployed web app.
12. Confirm a GitHub Actions scheduled workflow actually hits the Vercel
    endpoint (check a real workflow run, not just the variable value).
13. Only after all of the above: the VPS may be stopped/shut down.

Aiven/Vercel is now the authoritative production write-runtime for the
low-traffic period.
