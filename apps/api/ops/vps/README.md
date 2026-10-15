# Tapiz LMS API — VPS deployment

This stack is one of two **permanent, seasonal** production runtimes for the
LMS API and PostgreSQL — see [ARCHITECTURE.md](ARCHITECTURE.md)'s "Seasonal
dual-runtime model" and [SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md)
for the full model. It is authoritative during the active semester; Vercel
Functions + Aiven PostgreSQL are authoritative during the low-traffic period,
with the VPS fully shut down. Neither is a temporary bridge to the other. The
web application always calls whichever runtime is currently authoritative via
the `LMS_API_BASE_URL`/`VITE_TAPIZ_REST_API_URL` values set for that season —
never a hardcoded `api.tapiz.site` assumption in new code (see `CRONS.md`).
PostgreSQL has no host port and is reachable only on the private Compose
network; Valkey is **not** run locally by this stack at all in production —
VPS and Vercel share one external Aiven Valkey instance (see
ARCHITECTURE.md).

## Capacity baseline

Use a VPS with at least 4 vCPU, 8 GB RAM and enough SSD space for the database,
temporary logical dumps and growth. A properly sized host may run both Tapiz and
Aura Beats, but they need separate Compose projects, explicit container resource
limits and **exactly one shared Caddy ingress**. The existing Aura Beats host was
measured on 2026-09-06 at 2 vCPU/4 GB and is too small for both production
systems.

**Shared host, single ingress (binding constraint):** on any host that also runs
Aura Beats, no second Caddy instance may bind ports 80/443 — there is one shared
ingress for the whole host, not one per product. The shared configuration lives
in the separate `vps-gateway` project. Tapiz's four HTTP lanes join its dedicated
external `tapiz-edge` network under product-prefixed aliases; PostgreSQL, Valkey,
PgBouncer and worker remain private. The product `caddy` service is
an optional `standalone-ingress` profile for isolated rollback/local use only.

`docker-compose.yml` implements two capacity modes:

- **Initial** (single API process, `DB_POOL_MAX=10`, direct private PostgreSQL,
  no PgBouncer) — described in ARCHITECTURE.md's capacity table, not the
  topology currently checked into `docker-compose.yml`.
- **Burst, traffic-isolated by path** (`auth-api-1` + `auth-api-2` for
  `/api/auth/login` only, `scan-api` for `/api/attendance/scan(-student)` only,
  `general-api` for everything else, one `worker`, PgBouncer)
  — what `docker-compose.yml` actually defines today, and what an actual k6
  burst test measured passing (0 failures) on 2026-09-06. An earlier
  undifferentiated `api1`/`api2` design was tried first and measured causing a
  brief total outage under the same load — see ARCHITECTURE.md's Status
  section and `loadtest/README.md` for the full topology diagram, PgBouncer
  pool-sizing math, and why the split exists.

Valkey stays in the architecture regardless of mode. Attendance and quiz
submissions are buffered there before PostgreSQL flush, and several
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
scan-api/general-api lanes + PgBouncer + worker against fresh,
disposable local Postgres/Valkey volumes — never the AD Sistem production
database, never the Aiven dev database, never the named production volumes),
see [`loadtest/README.md`](loadtest/README.md). That harness never binds
80/443 (its Caddy listener uses a separate plain-HTTP `:8090` port instead)
and is safe to run alongside another local Caddy/Aura Beats instance. It has
already been run three times (2026-09-06) — see that file's Status section:
an undifferentiated two-replica design measured causing a brief total outage
under the target 500-login + 50-QR-scan scenario, and the traffic-isolated
topology currently checked in measured passing it with 0 failures.

## Initial migration off AD Sistem (one-time, not the seasonal switch)

This section describes the one-time move of production off the legacy AD
Sistem host onto this VPS stack — a different, one-way event from the
recurring seasonal VPS ⇄ Vercel/Aiven switching described above and in
`SEASONAL-RUNTIME-SWITCHING.md`. It happens once; seasonal switching then
happens every semester after.

**This section describes a future, separately-approved cutover. None of it has
been executed, and nothing in this repository connects to the AD Sistem
production database or the Aiven dev database automatically.** Do not run any
step below against either database without Danijel's explicit approval at
cutover time.

The short version: provision the host, validate the VPS stack against a
disposable copy of real production data first (no write-freeze needed for
this), then run the actual cutover as a second, final pass taken after a
write-freeze. **The full step-by-step procedure — including why this is two
separate dump passes, not one, and the explicit list of what must be
hard-blocked (mail/billing/storage side-effects) during the first,
non-authoritative pass — lives in
[BACKUP-RESTORE-RUNBOOK.md](BACKUP-RESTORE-RUNBOOK.md).** This section is
kept only as a short pointer so it doesn't drift out of sync with that file;
edit the runbook, not this list, when the procedure changes.

1. Provision the dedicated host, firewall it to SSH and HTTP/HTTPS, and install
   Docker. Keep database/cache ports private.
2. Run `BACKUP-RESTORE-RUNBOOK.md`'s Pass 1 (staging/compatibility test): dump
   production without a write-freeze, restore into an isolated, side-effect-
   blocked VPS staging environment, and validate schema/data/burst-test
   behavior at real production scale. Throw the staging copy away after.
3. Run the runbook's Pass 2 (final maintenance-window dump): announce the
   window, stop writes to the old API, flush `/api/attendance/flush` and
   `/api/knowledge/flush`, then take the dump and Valkey export that actually
   become the new production data.
4. Restore Pass 2's dump into the real production VPS, verify schema/row
   counts/sequences, populate `.env` with production secrets preserved
   verbatim (JWT, OAuth, WebAuthn), and smoke-test every critical flow on a
   temporary hostname before DNS moves.
5. Lower DNS TTL, cut over `api.tapiz.site`, and monitor through the rollback
   window exactly as the runbook describes — keep the AD Sistem production
   database intact and write-blocked until the new VPS is observed stable
   through at least one full GitHub Actions cadence cycle (see `CRONS.md`).

Do not perform the dump/restore while the old API can still accept writes. Do
not treat a same-disk Docker volume or dump as a backup; copy and restore-test
an encrypted artifact off-host.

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
