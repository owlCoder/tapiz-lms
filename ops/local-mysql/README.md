# Isolated local infrastructure

This folder provides isolated local infrastructure: MySQL 8.4 for LMS schema
work, Valkey 8 and MinIO with a bucket created on startup. The Compose stack
does not start or configure the LMS API or web app.

LMS data, including file metadata, lives on MySQL in `tapiz_app` (created by the
container on a fresh volume); file contents go to the MinIO bucket. Run the API and web with
`init-api-env.mjs`, then `npm run db:migrate` and `npm run seed:demo` in `apps/api`
(with `ops/local-mysql/api.env` loaded), then `npm run dev:local` (see the root
README). No migrations or application startup run automatically. MySQL server defaults are set to
`utf8mb4_0900_bin` and UTC. That collation is case- and accent-sensitive and
uses NO PAD behavior, so trailing spaces are significant in string comparisons.
A fresh volume creates the database from the configured server defaults.

## Start

From the `tapiz-lms` directory:

```sh
node ops/local-mysql/init-env.mjs
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml ps
```

`init-env.mjs` writes random credentials to `ops/local-mysql/.env` with mode
`0600`. It uses exclusive creation and exits without changing an existing file.
Compose requests loopback port bindings for MySQL `127.0.0.1:13306`, Valkey
`127.0.0.1:16379`, MinIO S3 API
`127.0.0.1:19000`, and MinIO console `127.0.0.1:19001`. A fixed Nginx TCP gateway publishes those four loopback
ports and forwards each to its one named backend on the private internal
network. MySQL, Valkey and MinIO have no published ports. Only the gateway is
also attached to a separate bridge for host port forwarding; its Nginx stream
configuration has four fixed listeners and four fixed destinations, with no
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
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml exec -T gateway nginx -t
nc -z 127.0.0.1 13306 && nc -z 127.0.0.1 16379 && nc -z 127.0.0.1 19000 && nc -z 127.0.0.1 19001
docker inspect --format '{{.State.Status}} exit={{.State.ExitCode}}' tapiz-mysql-local-minio-init-1
```

The first two commands exit successfully when their services are ready;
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
`tapiz-mysql-local_valkey_data` and `tapiz-mysql-local_minio_data`. This README does not provide a volume
deletion command; remove these only through an explicitly targeted cleanup
after confirming the exact local project and volume names.

This stack contains no production URLs, external networks, automatic SQL
migrations, API/web processes, or email or webhook
integrations.

## Local API isolation

`init-api-env.mjs` writes `api.env` with every outbound service target (mail,
PDF, Excel, OAuth clients) set to an explicit empty value, file storage pointed
at the local MinIO and `DB_SSL=false`. This matters: `src/index.ts` imports
`dotenv/config`, which fills every key missing from the process environment
from `apps/api/.env`, and that file can hold real service URLs. The
`dev:local` and `local:smoke` scripts also pass
`dotenv_config_path=../../ops/local-mysql/api.env`, so dotenv never reads
`apps/api/.env` on the local path. When starting the API by hand, use the same
argument.

## Local file storage

The API stores files itself, in the MinIO bucket. A new `api.env` already has
the settings. An `api.env` from before file storage moved into the API needs
these lines added by hand (user and password are `MINIO_ROOT_USER` and
`MINIO_ROOT_PASSWORD` from `.env`); its `STORAGE_SERVICE_*` lines, `storage.env`
and the `tapiz-mysql-local_storage_pg_data` volume are no longer used:

```sh
FILE_STORAGE_ENABLED=true
STORAGE_S3_ENDPOINT=http://127.0.0.1:19000
STORAGE_S3_BUCKET=tapiz-local
STORAGE_S3_REGION=us-east-1
STORAGE_S3_ACCESS_KEY_ID=<MINIO_ROOT_USER>
STORAGE_S3_SECRET_ACCESS_KEY=<MINIO_ROOT_PASSWORD>
```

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

The Vercel side is `apps/api/scripts/local/serverless/vercelEmulator.ts`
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
