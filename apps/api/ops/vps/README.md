# Tapiz LMS API — VPS deployment

This stack is one of two **permanent, seasonal** production runtimes for the
LMS API — see [ARCHITECTURE.md](ARCHITECTURE.md)'s "Seasonal
dual-runtime model" and [SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md)
for the full model. It is authoritative during the active semester; Vercel
Functions are authoritative during the low-traffic period, with the VPS fully
shut down. Both runtimes use the **same managed Aiven MySQL database**, so a
season switch moves API traffic only; no data is copied. Neither is a temporary bridge to the other. The
web application always calls whichever runtime is currently authoritative via
the `LMS_API_BASE_URL`/`VITE_TAPIZ_REST_API_URL` values set for that season —
never a hardcoded `api.tapiz.site` assumption in new code (see `CRONS.md`).
This stack runs **no database and no Valkey**: the database is Aiven MySQL 8.4
(`DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`/`DB_NAME`, `DB_SSL=true` and the
service CA in `DB_SSL_CA`; TLS is mandatory for any non-local host), and VPS and
Vercel share one external Aiven Valkey instance (see ARCHITECTURE.md). Schema
changes go through `npm run db:migrate` from `apps/api`, never from this stack.

## Capacity baseline

Use a VPS with at least 4 vCPU, 8 GB RAM and enough SSD space for images, logs and
growth (no database or dump lives on the VPS). A properly sized host may run both Tapiz and
Aura Beats, but they need separate Compose projects, explicit container resource
limits and **exactly one shared Caddy ingress**. The existing Aura Beats host was
measured on 2026-09-06 at 2 vCPU/4 GB and is too small for both production
systems.

**Shared host, single ingress (binding constraint):** on any host that also runs
Aura Beats, no second Caddy instance may bind ports 80/443 — there is one shared
ingress for the whole host, not one per product. The shared configuration lives
in the separate `vps-gateway` project. Tapiz's four HTTP lanes join its dedicated
external `tapiz-edge` network under product-prefixed aliases; the worker remains private. The product `caddy` service is
an optional `standalone-ingress` profile for isolated rollback/local use only.

`docker-compose.yml` implements two capacity modes:

- **Initial** (single API process, `DB_POOL_MAX=10`, direct to Aiven MySQL)
  — described in ARCHITECTURE.md's capacity table, not the
  topology currently checked into `docker-compose.yml`.
- **Burst, traffic-isolated by path** (`auth-api-1` + `auth-api-2` for
  `/api/auth/login` only, `scan-api` for `/api/attendance/scan(-student)` only,
  `general-api` for everything else, one `worker`)
  — what `docker-compose.yml` actually defines today, and what an actual k6
  burst test measured passing (0 failures) on 2026-09-06. An earlier
  undifferentiated `api1`/`api2` design was tried first and measured causing a
  brief total outage under the same load — see ARCHITECTURE.md's Status
  section and `loadtest/README.md` for the topology and why the split exists.
  Pool budget: `ARCHITECTURE.md` "Connection budget" (shared with the Vercel
  runtime, limited by the Aiven plan's `max_connections`).

Valkey stays in the architecture regardless of mode. Attendance and quiz
submissions are buffered there before the MySQL flush, and several
security/coordination flows require atomic commands. The container uses AOF
persistence and `noeviction`; it is not an expendable cache. Required server
settings, the current Aiven state and how to verify them: [VALKEY-CONFIG.md](VALKEY-CONFIG.md).

## Local validation

From the repository root:

```bash
cp apps/api/ops/vps/env.example apps/api/ops/vps/.env
# Fill every required value without copying dev secrets into production.
docker compose --env-file apps/api/ops/vps/.env \
  -f apps/api/ops/vps/docker-compose.yml config
docker compose --env-file apps/api/ops/vps/.env \
  -f apps/api/ops/vps/docker-compose.yml build auth-api-1 auth-api-2 scan-api general-api worker
```

For standalone ingress only, add `--profile standalone-ingress`; never use that
profile on a host where the platform gateway owns 80/443. Before a real gateway
activation, create `tapiz-edge` and follow the integration contract in the
gateway repository; do not attach private data services to it.

For the full burst-mode load test (traffic-isolated auth-api-1/auth-api-2/
scan-api/general-api lanes + worker against a fresh, disposable local
MySQL/Valkey — never the Aiven MySQL or Valkey services),
see [`loadtest/README.md`](loadtest/README.md). That harness never binds
80/443 (its Caddy listener uses a separate plain-HTTP `:8090` port instead)
and is safe to run alongside another local Caddy/Aura Beats instance. It has
already been run three times (2026-09-06) — see that file's Status section:
an undifferentiated two-replica design measured causing a brief total outage
under the target 500-login + 50-QR-scan scenario, and the traffic-isolated
topology currently checked in measured passing it with 0 failures.

## Moving the API onto the VPS

There is no data migration step. The data already lives in Aiven MySQL and both
runtimes connect to it. Activation is the seasonal switch in
[RUNBOOK-SEASON-START.md](RUNBOOK-SEASON-START.md): provision the host (firewall
to SSH and HTTP/HTTPS, Docker), fill `.env` from `env.example` with the **same
secrets as the current runtime** (JWT, OAuth, WebAuthn, `CRON_SECRET`) plus the
`DB_*`/`DB_SSL_CA`/`VALKEY_URL` values, allow the VPS egress IP in Aiven's allowed
IP list, validate on a temporary hostname, then hand over write authority.
Backups and restore verification: [BACKUP-RESTORE-RUNBOOK.md](BACKUP-RESTORE-RUNBOOK.md).
The former AD Sistem PostgreSQL host is only a read-only migration source
(`docs/modernization/`); this stack never connects to it.

## What remains external initially

Mail, storage, PDF/Excel, mailbox and telemetry are independent service
boundaries. Moving them is not required to remove the LMS API from Vercel and
should be handled one service at a time after the core cutover is stable. Ably
has been fully removed from this codebase (not just made optional) — there is
nothing left to migrate for it.

The target topology, cron ownership and capacity modes are recorded in
[ARCHITECTURE.md](ARCHITECTURE.md). VPS and Vercel are both permanent, seasonal
production runtimes — not a one-way cutover — see
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) and its two
directional runbooks for the switching procedure.
