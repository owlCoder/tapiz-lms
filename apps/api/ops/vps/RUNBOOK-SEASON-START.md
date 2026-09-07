# Runbook: season start (Aiven/serverless → VPS)

**MANUAL PROCEDURE — NEVER AUTOMATED, NEVER EXECUTED AS PART OF THIS TASK.**
This document describes the steps a real, separately-approved seasonal cutover
would take. Writing it down is not authorization to run it. See
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) for the
background model this implements.

## Preconditions (must all hold before starting)

- The Aiven logical replication preflight
  ([replication/subscriber-aiven.md](replication/subscriber-aiven.md)'s
  preflight section) has passed — plan/version/`aiven_extras`/network/firewall/
  privileges/WAL-slot recovery policy all confirmed for the real Aiven target.
- A stable VPS API hostname with valid TLS is provisioned. `tapizlms.vercel.app`
  and `tapiz-prod.vercel.app` are Vercel UI hosts and cannot double as this —
  this is a genuine manual precondition, not a placeholder to fill in later
  during the procedure itself.
- The real OVH load test has passed (see `loadtest/README.md`'s labeling — a
  local constrained simulation passing is not sufficient on its own).
- Off-host encrypted backup + restore-test of the current authoritative
  database has been performed recently, per the standing production backup
  requirement (`BACKUP-RESTORE-RUNBOOK.md`) — this runbook's own `pg_dump`
  step is a seasonal data transfer, not a substitute for that backup.

## Procedure

1. Set `CUTOVER_WRITE_FREEZE=true` on the currently-authoritative Vercel
   deployment and redeploy. New HTTP mutations now return 503
   `CUTOVER_FREEZE`; `/api/attendance/flush` and `/api/knowledge/flush` remain
   callable via `CRON_SECRET` (see `cutoverFreezeGate.ts`'s bypass).
2. Wait for in-flight Vercel invocations to finish. Bounded by `vercel.json`'s
   `maxDuration: 60` — waiting at least that long after the freeze redeploy is
   enough to be confident no pre-freeze invocation is still running.
3. Explicitly call `POST /api/attendance/flush` and `POST /api/knowledge/flush`
   (via `CRON_SECRET`) to drain any pending buffered writes out of the
   **shared Aiven Valkey** into Aiven Postgres. This step exists specifically
   because Valkey is shared between both runtimes (post-Faza-1) — pending
   attendance/quiz state accumulated during the serverless period must be
   flushed to Postgres before the dump below, or the VPS seed will be stale
   relative to what Valkey still holds even though the write-freeze is active.
4. Verify the relevant Valkey queues/counters are actually drained (e.g. via
   `replication/replication-status.mjs`-adjacent inspection or a direct Valkey
   check) before proceeding. Do not proceed on a timer or a guess.
5. `pg_dump` the Aiven production database; restore into a clean VPS
   PostgreSQL.
6. Verify: schema parity (`replication/schema-parity.mjs`), critical row
   counts, `refresh_tokens`, sequences.
7. Run `replication/publisher-setup.sql` against the VPS PostgreSQL (it is now
   the publisher).
8. Create the real Aiven subscription per
   [replication/subscriber-aiven.md](replication/subscriber-aiven.md), using
   `copy_data=false` (both sides were just seeded from the same consistent
   snapshot in steps 5-6, so an initial copy would be redundant and
   incorrect). This is a real, documented manual step — not executed as part
   of this task.
9. Set `RUNTIME_KIND=vps` and `ACTIVE_WRITE_RUNTIME=vps` on the VPS. Confirm
   the VPS now accepts writes (a real mutation succeeds).
10. Set `ACTIVE_WRITE_RUNTIME=vps` on the Vercel deployment (its own
    `RUNTIME_KIND=serverless` now mismatches, so it remains standby under the
    ownership gate — this is expected). Confirm a Vercel mutation attempt
    returns 503 `RUNTIME_STANDBY`, not `CUTOVER_FREEZE` — this proves Vercel
    is now demoted by ownership, not merely still frozen.
11. Run a VPS smoke test (health, login, refresh, QR scan, quiz flush).
12. Set the GitHub repository variable `LMS_API_BASE_URL` to the VPS hostname
    from the preconditions above. Set the web deployment's
    `VITE_TAPIZ_REST_API_URL` to the same VPS API URL. Redeploy web. Update
    any spoke-product OAuth client configuration that points at LMS's base
    URL — see [replication/INBOUND-CALLBACK-AUDIT.md](replication/INBOUND-CALLBACK-AUDIT.md).
13. Lift the freeze on VPS (`CUTOVER_WRITE_FREEZE=false`, restart/redeploy) —
    writes are now fully open.
14. Make a controlled test write on VPS and confirm it appears on the Aiven
    subscriber (`replication/replication-status.mjs`, or a direct row check).

VPS is now the authoritative production write-runtime for the season.
