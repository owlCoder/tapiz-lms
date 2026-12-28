#!/usr/bin/env bash
# Checks the API's SQL against a throwaway TiDB, which is how the production database behaves
# (local development and CI run MySQL 8.4). Run it with `npm run test:tidb`.
#
#   1. applies drizzle/*.sql to an empty TiDB
#   2. runs the integration tests against it
#   3. calls every registered route against a demo-seeded copy (tidb/routeSweep.ts)
#   4. fails on any statement the TiDB server rejected for a reason other than bad test data
#
# Needs Docker, the `mysql` client and `redis-server`. Pulls the TiDB image on first use and
# removes the container afterwards. Nothing here reads .env or reaches a real service.
set -euo pipefail
cd "$(dirname "$0")/../.."

TIDB_IMAGE="${TIDB_IMAGE:-pingcap/tidb:v8.5.7}"
CONTAINER=tapiz-tidb-check
TIDB_PORT=34000   # also allowed by tests/helpers/mysqlTestContext.ts and tidb/routeSweep.ts
VALKEY_PORT=36379

for tool in docker mysql redis-server redis-cli; do
  command -v "$tool" >/dev/null || { echo "Missing tool: $tool" >&2; exit 1; }
done
if redis-cli -p "$VALKEY_PORT" ping >/dev/null 2>&1; then
  echo "Port $VALKEY_PORT is already in use." >&2
  exit 1
fi

WORK="$(mktemp -d)"
cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
  redis-cli -p "$VALKEY_PORT" shutdown nosave >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

unset DATABASE_URL CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_ANALYTICS_TOKEN
export NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null
export DB_HOST=127.0.0.1 DB_PORT=$TIDB_PORT DB_USER=tapiz_runtime_test DB_PASSWORD='' DB_NAME=tapiz_runtime_test
export DB_SSL=false DB_POOL_MAX=4 TAPIZ_MYSQL_TEST=1
export VALKEY_URL="redis://127.0.0.1:$VALKEY_PORT" TAPIZ_TEST_VALKEY_URL="redis://127.0.0.1:$VALKEY_PORT"
export CLIENT_URL=http://localhost:5173 CRON_SECRET=tidbcheck-cron
export JWT_SECRET=tidbcheck-jwt-secret-000000000000000000000000
export JWT_REFRESH_SECRET=tidbcheck-refresh-secret-11111111111111111
# Outbound services point at a closed port, so nothing leaves this machine.
for service in MAIL PDF EXCEL; do
  export "${service}_SERVICE_URL=http://127.0.0.1:9" "${service}_SERVICE_SECRET=tidbcheck"
done
# File storage is on, so its queries run; the bucket is that same closed port.
export FILE_STORAGE_ENABLED=true STORAGE_S3_ENDPOINT=http://127.0.0.1:9 STORAGE_S3_BUCKET=tidbcheck
export STORAGE_S3_ACCESS_KEY_ID=tidbcheck STORAGE_S3_SECRET_ACCESS_KEY=tidbcheck
SIS_SYNC_ENCRYPTION_KEY="$(printf 'a%.0s' $(seq 64))"
INTEGRATION_SECRET_KEY="$(printf 'b%.0s' $(seq 64))"
export SIS_SYNC_ENCRYPTION_KEY INTEGRATION_SECRET_KEY

tidb() { mysql --no-defaults -uroot -h127.0.0.1 -P"$TIDB_PORT" "$@"; }

reset_database() {
  tidb -e "DROP DATABASE IF EXISTS tapiz_runtime_test;
    CREATE DATABASE tapiz_runtime_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
    CREATE USER IF NOT EXISTS 'tapiz_runtime_test'@'%';
    GRANT ALL ON tapiz_runtime_test.* TO 'tapiz_runtime_test'@'%'"
  # TiDB rejects literal expression defaults (JSON and TEXT columns) and the draft expiry
  # interval. The schema sets those values in the app ($defaultFn), so they are dropped here.
  local migration
  for migration in drizzle/*.sql; do
    sed -E "s/--> statement-breakpoint//g
      s/ DEFAULT \('([^'\\\\]|''|\\\\.)*'\)//g
      s/ DEFAULT \(CURRENT_TIMESTAMP\(6\) \+ INTERVAL 7 DAY\)//g" "$migration" \
      | tidb tapiz_runtime_test || { echo "Migration failed on TiDB: $migration" >&2; return 1; }
  done
}

echo "== Starting $TIDB_IMAGE"
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d --name "$CONTAINER" -p "127.0.0.1:$TIDB_PORT:4000" "$TIDB_IMAGE" >/dev/null
redis-server --port "$VALKEY_PORT" --bind 127.0.0.1 --save "" --appendonly no --daemonize yes >/dev/null
for _ in $(seq 60); do tidb -e "SELECT 1" >/dev/null 2>&1 && break; sleep 1; done

echo "== Applying migrations"
reset_database

echo "== Integration tests"
tests_status=0
npx tsx --import ./tests/testLifecycle.ts --test "tests/**/*.integration.test.ts" || tests_status=$?

echo "== Route sweep"
export NODE_ENV=development
reset_database
redis-cli -p "$VALKEY_PORT" flushall >/dev/null
npx tsx scripts/seed-demo.ts >"$WORK/seed.log" 2>&1 || { tail -20 "$WORK/seed.log"; exit 1; }
SUPER_ADMIN_EMAIL=sweep-admin@demo.tapiz.local SUPER_ADMIN_PASSWORD=Sweep-only-password-1 \
  npx tsx scripts/seed-admin.ts >"$WORK/seed.log" 2>&1 || { tail -20 "$WORK/seed.log"; exit 1; }
npx tsx scripts/local/tidb/routeSweep.ts >"$WORK/sweep.log" 2>&1 || { tail -40 "$WORK/sweep.log"; exit 1; }
grep '^SWEEP' "$WORK/sweep.log" | head -1

echo "== Statements TiDB rejected"
# A statement that must fail, so a change in TiDB's log format cannot turn this check silently green.
mysql --no-defaults -utapiz_runtime_test -h127.0.0.1 -P"$TIDB_PORT" tapiz_runtime_test \
  -e "SELECT * FROM tidbcheck_canary" >/dev/null 2>&1 || true
sleep 2
errors_status=0
docker logs "$CONTAINER" 2>&1 | node scripts/local/tidb/serverErrors.mjs || errors_status=$?

if [ "$tests_status" -ne 0 ] || [ "$errors_status" -ne 0 ]; then
  echo "TiDB check failed (integration tests: $tests_status, server errors: $errors_status)." >&2
  exit 1
fi
echo "TiDB check passed."
