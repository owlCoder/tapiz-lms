# Runbook: season start (Vercel → VPS)

**MANUAL PROCEDURE — NEVER AUTOMATED, NEVER EXECUTED AS PART OF THIS TASK.**
This document describes the steps a real, separately-approved seasonal switch
would take. Writing it down is not authorization to run it. See
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) for the model.

Both runtimes use the same Aiven MySQL and Aiven Valkey, so **no data moves**:
this switch only changes which runtime serves traffic and holds write authority.

## Preconditions (must all hold before starting)

- The VPS stack is running in standby (`RUNTIME_KIND=vps`, `ACTIVE_WRITE_RUNTIME`
  still pointing at `serverless`) with `.env` carrying the **same** JWT/refresh/
  OAuth/WebAuthn/`CRON_SECRET` values as Vercel, the `DB_*`/`DB_SSL_CA`/
  `VALKEY_URL` values, and the VPS egress IP in Aiven's allowed-IP lists.
  Health checks pass and the lanes connect to MySQL over verified TLS.
- A stable VPS API hostname with valid TLS is provisioned.
  `tapizlms.vercel.app` and `tapiz-prod.vercel.app` are Vercel UI hosts and
  cannot double as this.
- The real OVH load test has passed (see `loadtest/README.md`'s labeling — a
  local constrained simulation is not sufficient on its own).
- A recent Aiven backup exists and a restore verification has been done
  (`BACKUP-RESTORE-RUNBOOK.md`). Schema is already migrated to the version both
  runtimes run (`npm run db:migrate` is a separate, approved step, not part of
  this runbook).
- Connection budget re-checked: VPS pools + Vercel pools fit under the Aiven
  plan's `max_connections` (verify on the Aiven plan; `ARCHITECTURE.md`).

## Procedure

1. Set `CUTOVER_WRITE_FREEZE=true` on the currently-authoritative Vercel
   deployment and redeploy. New HTTP mutations now return 503
   `CUTOVER_FREEZE`; `/api/attendance/flush` and `/api/knowledge/flush` remain
   callable via `CRON_SECRET` (see `cutoverFreezeGate.ts`'s bypass).
2. Wait for in-flight Vercel invocations to finish. Bounded by `vercel.json`'s
   `maxDuration: 60` — waiting at least that long after the freeze redeploy is
   enough to be confident no pre-freeze invocation is still running.
3. Call `POST /api/attendance/flush` and `POST /api/knowledge/flush` (via
   `CRON_SECRET`) to drain pending buffered writes from the shared Aiven Valkey
   into MySQL, then verify the relevant Valkey queues/counters are actually
   drained. Do not proceed on a timer or a guess. (The VPS could also drain them
   after promotion; draining first keeps the handoff state easy to reason about.)
4. Zero-writer handoff: set `ACTIVE_WRITE_RUNTIME=vps` on the Vercel deployment
   (its `RUNTIME_KIND=serverless` now mismatches, so it becomes standby) and
   redeploy. Confirm a Vercel mutation attempt returns 503 `RUNTIME_STANDBY`, not
   `CUTOVER_FREEZE` — this proves Vercel is demoted by ownership, not merely
   still frozen.
5. Only now set `RUNTIME_KIND=vps` and `ACTIVE_WRITE_RUNTIME=vps` on the VPS (with
   `CUTOVER_WRITE_FREEZE` unset/false) and restart the lanes. Confirm a real
   mutation succeeds.
6. Run a VPS smoke test (health, login, refresh, QR scan, quiz flush, a read that
   hits MySQL).
7. Set the GitHub repository variable `LMS_API_BASE_URL` to the VPS hostname. Set
   the web deployment's `VITE_TAPIZ_REST_API_URL` to the same URL. Redeploy web.
   Update any spoke-product OAuth client configuration (`OAUTH_CLIENTS`, redirect
   URLs) that points at LMS's base URL.
8. Confirm a GitHub Actions scheduled workflow actually hits the VPS (check a
   real run, not just the variable value).

VPS is now the authoritative production write-runtime for the season.

**Rollback:** if the smoke test fails, repeat the handoff in reverse (demote the
VPS by flipping `ACTIVE_WRITE_RUNTIME`, confirm `RUNTIME_STANDBY`, then promote
Vercel). No data needs to be restored because there is only one database.
