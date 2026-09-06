# Tapiz LMS API — VPS deployment

This stack is the migration target for the LMS API, PostgreSQL and Valkey. The
web application can remain on Vercel and continue calling `https://api.tapiz.site/api`.
PostgreSQL and Valkey have no host ports and are reachable only on the private
Compose network.

## Capacity baseline

Use a VPS with at least 4 vCPU, 8 GB RAM and enough SSD space for the database,
temporary logical dumps and growth. A properly sized host may run both Tapiz and
Aura Beats, but they need separate Compose projects, explicit container resource
limits and **exactly one shared Caddy ingress**. The existing Aura Beats host was
measured on 2026-09-06 at 2 vCPU/4 GB and is too small for both production
systems.

**Shared host, single ingress (binding constraint):** on any host that also runs
Aura Beats, no second Caddy instance may bind ports 80/443 — there is one shared
ingress for the whole host, not one per product. If Aura Beats already owns
80/443, attach Tapiz's routes to that existing Caddy instance's config instead of
starting this stack's own `caddy` service.

`docker-compose.yml` implements two capacity modes:

- **Initial** (single API process, `DB_POOL_MAX=10`, direct private PostgreSQL,
  no PgBouncer) — described in ARCHITECTURE.md's capacity table, not the
  topology currently checked into `docker-compose.yml`.
- **Burst, traffic-isolated by path** (`auth-api-1` + `auth-api-2` for
  `/api/auth/login` only, `scan-api` for `/api/attendance/scan(-student)` only,
  `general-api` for everything else, one `worker`, PgBouncer, one `scheduler`)
  — what `docker-compose.yml` actually defines today, and what an actual k6
  burst test measured passing (0 failures) on 2026-09-06. An earlier
  undifferentiated `api1`/`api2` design was tried first and measured causing a
  brief total outage under the same load — see ARCHITECTURE.md's Status
  section and `loadtest/README.md` for the full topology diagram, PgBouncer
  pool-sizing math, and why the split exists.

Valkey stays in the architecture regardless of mode. Attendance and quiz
submissions are buffered there before PostgreSQL flush, and several
security/coordination flows require atomic commands. The container uses AOF
persistence and `noeviction`; it is not an expendable cache.

## Local validation

From the repository root:

```bash
cp apps/api/ops/vps/env.example apps/api/ops/vps/.env
# Fill every required value without copying dev secrets into production.
docker compose --env-file apps/api/ops/vps/.env \
  -f apps/api/ops/vps/docker-compose.yml config
docker compose --env-file apps/api/ops/vps/.env \
  -f apps/api/ops/vps/docker-compose.yml build auth-api-1 auth-api-2 scan-api general-api worker scheduler
```

Do not start this production-shaped stack against a port already owned by
another Caddy instance. For a smoke test on the Aura host, omit this stack's
`caddy` service and attach the route deliberately to the existing ingress.

For the full burst-mode load test (traffic-isolated auth-api-1/auth-api-2/
scan-api/general-api lanes + PgBouncer + worker + scheduler against fresh,
disposable local Postgres/Valkey volumes — never the AD Sistem production
database, never the Aiven dev database, never the named production volumes),
see [`loadtest/README.md`](loadtest/README.md). That harness never binds
80/443 (its Caddy listener uses a separate plain-HTTP `:8090` port instead)
and is safe to run alongside another local Caddy/Aura Beats instance. It has
already been run three times (2026-09-06) — see that file's Status section:
an undifferentiated two-replica design measured causing a brief total outage
under the target 500-login + 50-QR-scan scenario, and the traffic-isolated
topology currently checked in measured passing it with 0 failures.

## Production migration order

**This section describes a future, separately-approved cutover. None of it has
been executed, and nothing in this repository connects to the AD Sistem
production database or the Aiven dev database automatically.** Do not run any
step below against either database without Danijel's explicit approval at
cutover time.

1. Provision the dedicated host, firewall it to SSH and HTTP/HTTPS, and install
   Docker. Keep database/cache ports private.
2. Populate `.env` from the current production settings. Preserve JWT and OAuth
   secrets for the first cutover so existing sessions and SSO clients continue
   to work.
3. Build the API and start only PostgreSQL and Valkey. Verify their health.
4. Announce a maintenance window. Stop writes to the old API, then flush both
   `/api/attendance/flush` and `/api/knowledge/flush` with `CRON_SECRET`.
5. Create a logical PostgreSQL dump containing the `public` and `billing`
   schemas. The `cron` schema is provider-specific and is intentionally replaced
   by the existing authenticated scheduled endpoints.
6. Export and restore the AD Sistem production Valkey RDB. This is required even after flushing:
   long-lived attendance assistant-lock keys encode first-scan ownership and
   must not silently disappear during migration.
7. Restore into the private PostgreSQL container and verify schema/table counts,
   row counts for critical identity/attendance/quiz tables, constraints and
   sequences before starting the API.
8. Start the API, exercise health, login/refresh, WebAuthn, QR attendance,
   quiz submit/flush, file access and every SSO callback through a temporary host.
9. Lower DNS TTL, move `api.tapiz.site` to the new host, verify public TLS/CORS,
   and monitor errors, pool waiters, memory, disk and flush heartbeats.
10. Keep the AD Sistem production database intact and blocked from new writes
    for the rollback window. Take an encrypted off-host backup of the new
    PostgreSQL and Valkey data before decommissioning anything.

Do not perform the dump/restore while the old API can still accept writes. Do
not treat a same-disk Docker volume or dump as a backup; copy and restore-test an
encrypted artifact off-host.

## What remains external initially

Mail, storage, PDF/Excel, mailbox and telemetry are independent service
boundaries. Moving them is not required to remove the LMS API from Vercel and
should be handled one service at a time after the core cutover is stable. Ably
has been fully removed from this codebase (not just made optional) — there is
nothing left to migrate for it.

The target topology, scheduler ownership and capacity modes are recorded in
[ARCHITECTURE.md](ARCHITECTURE.md). The serverless return plan is intentionally
kept in [SERVERLESS-REVERSION.md](SERVERLESS-REVERSION.md).
