# Isolated local infrastructure

This folder provides isolated local infrastructure: MySQL 8.4 for LMS schema
work, Valkey 8, MinIO with a bucket created on startup, and a separate
PostgreSQL 16 database for Tapiz Storage metadata. The user approved this
Storage database as a separate empty local service; it is not shared with LMS.
The Compose stack does not start or configure the LMS API, web app, or Tapiz
Storage service.

LMS data lives on MySQL (`tapiz_local` = verified production snapshot,
`tapiz_app` = runtime database built from the reviewed migrations); Tapiz
Storage gets its own PostgreSQL metadata database. Run the API and web with
`init-api-env.mjs` + `npm run local:seed` / `npm run dev:local` (see
`CURRENT-PROGRESS.md` at the repo root). No migrations or application startup
run automatically. MySQL server defaults are set to
`utf8mb4_0900_bin` and UTC. That collation is case- and accent-sensitive and
uses NO PAD behavior, so trailing spaces are significant in string comparisons.
The already-existing `tapiz_local` database volume retains its earlier default
collation (`utf8mb4_0900_ai_ci`); it was not changed. A fresh volume will create
the database from the configured server defaults. Foreign-key behavior, indexes
and collations still need review per column before any schema migration.
The Storage metadata database is named and owned separately as
`tapiz_storage_local`; the gateway publishes it on `127.0.0.1:15432` for the
locally run Storage service (see "Local Tapiz Storage" below).

## Start

From the `tapiz-lms` directory:

```sh
node ops/local-mysql/init-env.mjs
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml ps
```

If this folder already has its generated `.env` from an earlier run, append a
fresh Storage password once without changing the existing credentials:

```sh
node --input-type=module -e 'import { randomBytes } from "node:crypto"; import { open } from "node:fs/promises"; const p="ops/local-mysql/.env"; const h=await open(p,"r+"); try { const s=await h.readFile("utf8"); if (/^STORAGE_DB_PASSWORD=.+$/m.test(s)) { console.log("Storage DB credential already present."); } else { await h.appendFile(`${s.endsWith("\n")?"":"\n"}STORAGE_DB_PASSWORD=${randomBytes(32).toString("hex")}\n`); console.log("Added Storage DB credential."); } } finally { await h.close(); }'
```

`init-env.mjs` writes random credentials to `ops/local-mysql/.env` with mode
`0600`. It uses exclusive creation and exits without changing an existing file.
Compose requests loopback port bindings for MySQL `127.0.0.1:13306`, Valkey
`127.0.0.1:16379`, Storage PostgreSQL `127.0.0.1:15432`, MinIO S3 API
`127.0.0.1:19000`, and MinIO console `127.0.0.1:19001`. A fixed Nginx TCP gateway publishes those four loopback
ports and forwards each to its one named backend on the private internal
network. MySQL, Valkey, Storage PostgreSQL and MinIO have no published ports. Only the gateway is
also attached to a separate bridge for host port forwarding; its Nginx stream
configuration has five fixed listeners and five fixed destinations, with no
HTTP CONNECT or user-controlled destination resolution.

The MinIO initialization container creates the configured bucket idempotently.
The container retries temporary endpoint startup failures for up to 60 seconds,
then exits with a diagnostic. Authentication and other non-transient S3 errors
fail immediately. Use `http://127.0.0.1:19000` for host S3 clients and
`http://minio:9000` from a service on the internal Compose network.

## Health checks

These commands validate the services without displaying credentials:

```sh
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml exec -T mysql sh -lc 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqladmin ping -h 127.0.0.1 -uroot --silent >/dev/null 2>&1'
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml exec -T valkey valkey-cli ping
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml exec -T storage-postgres pg_isready -U tapiz_storage_local -d tapiz_storage_local
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml exec -T gateway nginx -t
nc -z 127.0.0.1 13306 && nc -z 127.0.0.1 16379 && nc -z 127.0.0.1 19000 && nc -z 127.0.0.1 19001
docker inspect --format '{{.State.Status}} exit={{.State.ExitCode}}' tapiz-mysql-local-minio-init-1
```

The first three commands exit successfully when their services are ready;
`nginx -t` validates the fixed stream configuration, and the `nc` checks verify
all four loopback listeners are reachable from the host. The initializer's
`exited exit=0` status confirms it reached MinIO and created or found the
bucket. These checks do not display credentials.

The official Nginx image's stream module was checked with:

```sh
docker image inspect --format '{{index .RepoDigests 0}}' nginx:1.28-alpine
docker run --rm --entrypoint nginx nginx@sha256:a8b39bd9cf0f83869a2162827a0caf6137ddf759d50a171451b335cecc87d236 -V 2>&1
```

The pinned image reports `--with-stream` in its build options.

## Stop and data

Stop the services while preserving their named data volumes:

```sh
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml down
```

The named volumes are `tapiz-mysql-local_mysql_data`,
`tapiz-mysql-local_valkey_data`, `tapiz-mysql-local_minio_data`, and
`tapiz-mysql-local_storage_pg_data`. This README does not provide a volume
deletion command; remove these only through an explicitly targeted cleanup
after confirming the exact local project and volume names.

This stack contains no production URLs, external networks, automatic SQL
migrations, API/web processes, or email, billing, webhook, and telemetry
integrations.

## Local API isolation

`init-api-env.mjs` writes `api.env` with every outbound service target (mail,
mailbox, PDF, Excel, telemetry, storage, OAuth clients) set to an explicit
empty value and `DB_SSL=false`. This matters: `src/index.ts` imports
`dotenv/config`, which fills every key missing from the process environment
from `apps/api/.env`, and that file can hold real service URLs. The
`dev:local` and `local:smoke` scripts also pass
`dotenv_config_path=../../ops/local-mysql/api.env`, so dotenv never reads
`apps/api/.env` on the local path. When starting the API by hand, use the same
argument.

## Local Tapiz Storage

Document bodies and editor images go through the real Storage service
(`tapiz-services/storage`), run locally against `tapiz_storage_local` and MinIO:

```sh
node ops/local-mysql/init-storage-env.mjs   # once; writes storage.env, points api.env at http://127.0.0.1:3005
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml exec -T storage-postgres \
  sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE EXTENSION IF NOT EXISTS pg_trgm"'
cd ../tapiz-services/storage
set -a; . ../../tapiz-lms/ops/local-mysql/storage.env; set +a
npx drizzle-kit push --force && node scripts/seed-local.mjs
../../tapiz-lms/node_modules/.bin/tsx --env-file=../../tapiz-lms/ops/local-mysql/storage.env src/index.ts
```

`storage.env` and the API's `STORAGE_SERVICE_SECRET` share one fresh random
secret; the admin plane shares the local API's `JWT_SECRET`. Nothing points at
production storage or R2.

## Production-shaped profile (Aiven free tier + Vercel)

`npm run dev:local` is one long-lived Node process with a 10-connection pool
and a roomy MySQL. Production is different: Vercel Fluid compute (read from the
project settings 2026-10-21: fra1, 2 GB, Node 24) with `DB_POOL_MAX=1` per
instance, against a shared Aiven MySQL free-tier server. This profile reproduces
those limits locally.

`compose.aiven-free.yaml` overlays the values read from production
(`SHOW GLOBAL VARIABLES` / Valkey `INFO`, read only, 2026-10-21):

- MySQL: 1 CPU, 1 GB, `innodb_buffer_pool_size=32M`, `max_connections=76`
  (LMS-only from now on: the other Tapiz products on that server are being shut down),
  Aiven's ANSI `sql_mode` (`ANSI_QUOTES`, `PIPES_AS_CONCAT`, `IGNORE_SPACE`,
  `STRICT_ALL_TABLES`), `sql_require_primary_key=ON`, server collation
  `utf8mb4_0900_ai_ci`, binlog with `sync_binlog=1`, verified TLS.
- Valkey: `maxmemory 298mb`, `noeviction`, RDB snapshots only (no AOF),
  300 s idle timeout.

```sh
node ops/local-mysql/init-tls.mjs        # once: local CA + server cert (gitignored tls/)
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml \
  -f ops/local-mysql/compose.aiven-free.yaml up -d mysql valkey
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml restart gateway
```

Restart the gateway after recreating MySQL or Valkey: Nginx keeps the old
container addresses. Run `up -d` without the second `-f` to return to the
defaults; the data volumes are the same. With ANSI quotes on, string literals
in ad hoc SQL must use single quotes (`'Threads_connected'`, not `"..."`).

The Vercel side is `apps/api/scripts/modernization/serverless/vercelEmulator.ts`
(behaviour documented in its header): the compiled `dist/api/index.js` per
instance process, freeze after each invocation (SIGSTOP, honoring `waitUntil`),
60 s limit, 4.5 MB body limit, idle eviction that leaves server-side MySQL
connections open, per-instance TCP relays with added latency and connection
counting, verified TLS to MySQL. Scenarios use real identities from `tapiz_app`
with tokens minted from the local `JWT_SECRET`:

```sh
npm run build --workspace=apps/api
npm run local:serverless --workspace=apps/api -- --quiet [--concurrency 30] [--prewarm 20]
npm run local:smoke --workspace=apps/api        # every GET route x role
npm run local:class-burst --workspace=apps/api  # app open + QR burst + roster polling
npm run local:quiz-burst --workspace=apps/api   # quiz start + simultaneous submit
curl -s localhost:3001/__emu/stats
```

`--concurrency 1` is classic one-request-per-instance (worst case for MySQL
connections). Dozens of instances booting at once saturate this machine's CPU,
which a Vercel instance (own vCPU) does not; `--prewarm N` boots and loads N
instances first so that artifact does not leak into the measurements.
