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

**Never write directly to a target that is still an active logical
subscriber — application traffic or manual/operator writes alike.** While
Aiven is subscribed to the VPS publisher (steps 1-7 below), Aiven is not a
usable read/write target regardless of how caught-up replication appears to
be: a real local Docker proof demonstrated that a write landing on the
subscriber while the subscription is live collides with an in-flight
replicated row and crashes the logical replication apply worker with
`conflict=insert_exists`, requiring the apply worker to restart and retry
indefinitely until the conflicting row is manually resolved. The correct
order is always: keep the target's application writes frozen → confirm
replication is fully caught up (step 4) → sync sequences (step 6) → tear the
subscription down cleanly (step 8) → only then allow writes on the promoted
target (step 9).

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
   confirm **both** of the following before reporting success — checking only
   the first is not sufficient and was a real bug found by the local Docker
   proof (see `RUNBOOK-SEASON-END.md`'s own history / the final task report's
   "bugs found" section):
   - `pg_stat_subscription`'s applied/replay position (`latest_end_lsn`) has
     reached the captured barrier LSN — proves the barrier was **applied**,
     not merely received/flushed over the wire.
   - Every relevant entry in `pg_subscription_rel` has `srsubstate` `r`
     (ready) or `s` (synchronized) — proves each table's **initial
     tablesync** has actually finished. A table can report the correct WAL
     position on the subscription as a whole while a table with pre-existing
     rows is still mid-initial-copy (`srsubstate` `i`/init or `d`/copying),
     because per-table initial copy runs on separate tablesync workers,
     decoupled from the main apply worker's WAL stream position.
   **ABORT on timeout. Do not proceed unless both conditions are confirmed.**
   Do not write to the target while the subscription is still active, even
   after the barrier is confirmed — see the "never write to a live
   subscriber" rule below (step 8 tears the subscription down first).
5. Run `replication/schema-parity.mjs` once more.
6. Only after step 4 has confirmed both conditions, run
   `replication/sync-sequences.mjs` — it copies the source's real sequence
   state (`last_value`/`is_called`), not a `MAX(id) + safety increment`
   guess, and sanity-checks that state against both the source's and the
   target's own table data before applying it. Running this before
   replication readiness is confirmed can copy a source sequence state that
   does not yet account for rows still in flight, producing a primary-key
   collision on the very next write after promotion — this exact bug was
   caught by the local Docker proof and by the refresh-continuity e2e test
   (see the final task report).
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
