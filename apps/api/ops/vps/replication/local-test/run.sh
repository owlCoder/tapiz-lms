#!/usr/bin/env bash
# Full local proof sequence for the replication toolkit, against disposable
# Docker Postgres containers only. Never touches Aiven, AD Sistem, or
# pg-tapiz-dev. Proves standard PostgreSQL CREATE SUBSCRIPTION mechanics —
# see ../subscriber-aiven.md for why this does not validate the real Aiven
# aiven_extras procedure.
#
# Uses `docker compose exec ... psql` (psql inside the containers) rather than
# a host-installed psql client, so this runs the same way regardless of what
# is installed on the operator's machine.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPL_DIR="$(dirname "$SCRIPT_DIR")"
cd "$SCRIPT_DIR"

DB_USER="tapiz_repl_test"
DB_NAME="tapiz_repl_test"
PG_A_URL="postgres://tapiz_repl_test:tapiz_repl_test@localhost:15500/tapiz_repl_test"
PG_B_URL="postgres://tapiz_repl_test:tapiz_repl_test@localhost:15501/tapiz_repl_test"
PASS=0
FAIL=0

pass() { echo "PASS: $1"; PASS=$((PASS + 1)); }
fail() { echo "FAIL: $1"; FAIL=$((FAIL + 1)); }

psql_a() { docker compose -f docker-compose.yml exec -T pg-a psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 "$@"; }
psql_b() { docker compose -f docker-compose.yml exec -T pg-b psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 "$@"; }

cleanup() {
  echo "--- tearing down ---"
  docker compose -f docker-compose.yml down -v --remove-orphans >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "--- bringing up pg-a / pg-b ---"
docker compose -f docker-compose.yml up -d --wait

echo "--- seeding identical schema AND identical pre-existing rows on both ---"
# Mirrors the real seasonal scenario: RUNBOOK-SEASON-START.md's pg_dump/restore has already
# put identical data on both sides BEFORE the subscription is ever created. A test that starts
# both tables empty never actually exercises copy_data — with nothing to copy, copy_data=true
# and copy_data=false behave identically, silently passing regardless of which one is used.
SEED_SQL="CREATE TABLE test_items (id serial PRIMARY KEY, label text NOT NULL);"
psql_a -c "$SEED_SQL"
psql_b -c "$SEED_SQL"
psql_a -c "INSERT INTO test_items (id, label) VALUES (1, 'pre-existing-a'), (2, 'pre-existing-b');"
psql_a -c "SELECT setval('test_items_id_seq', 2, true);"
# Same consistent snapshot restored on both sides, exactly like a real pg_dump/restore would
# produce — not INSERTed independently on pg-b, so there is no risk of the two rows drifting.
psql_b -c "INSERT INTO test_items (id, label) VALUES (1, 'pre-existing-a'), (2, 'pre-existing-b');"
psql_b -c "SELECT setval('test_items_id_seq', 2, true);"

echo "--- creating publication on pg-a ---"
psql_a -c "CREATE PUBLICATION tapiz_test_publication FOR ALL TABLES;"

echo "--- creating LOCAL subscription on pg-b with copy_data=false (stand-in only, NOT the Aiven procedure) ---"
# copy_data=false is mandatory here: pg-b already holds the publisher's pre-existing rows from
# the simulated pg_dump/restore above. copy_data=true (the default) would attempt a redundant
# initial table copy on top of those rows and collide on the primary key (id=1, id=2) — this is
# the exact "already-seeded target" bug RUNBOOK-SEASON-START.md step 8 and subscriber-aiven.md
# both warn about. Only a target seeded from the SAME consistent snapshot as the publisher may
# use copy_data=false; an unseeded/empty target must use copy_data=true (or a separate initial
# sync) instead.
PG_A_DOCKER_URL="postgres://tapiz_repl_test:tapiz_repl_test@pg-a:5432/tapiz_repl_test"
psql_b -c "
  CREATE SUBSCRIPTION tapiz_test_subscription
  CONNECTION '$PG_A_DOCKER_URL'
  PUBLICATION tapiz_test_publication
  WITH (copy_data = false);
"
sleep 3

echo "--- verify copy_data=false did not duplicate or touch the pre-existing rows ---"
PRE_EXISTING_COUNT=$(psql_b -t -A -c "SELECT count(*) FROM test_items WHERE id IN (1, 2);")
[ "$PRE_EXISTING_COUNT" = "2" ] && pass "pre-existing rows intact, no duplicate-copy collision" || fail "pre-existing row count wrong after subscribe (got $PRE_EXISTING_COUNT, expected 2)"

echo "--- INSERT replication ---"
psql_a -c "INSERT INTO test_items (label) VALUES ('first');"
sleep 2
COUNT=$(psql_b -t -A -c "SELECT count(*) FROM test_items WHERE label = 'first';")
[ "$COUNT" = "1" ] && pass "INSERT replication" || fail "INSERT replication (got count=$COUNT)"

echo "--- UPDATE replication ---"
psql_a -c "UPDATE test_items SET label = 'updated' WHERE label = 'first';"
sleep 2
COUNT=$(psql_b -t -A -c "SELECT count(*) FROM test_items WHERE label = 'updated';")
[ "$COUNT" = "1" ] && pass "UPDATE replication" || fail "UPDATE replication (got count=$COUNT)"

echo "--- DELETE replication ---"
psql_a -c "DELETE FROM test_items WHERE label = 'updated';"
sleep 2
COUNT=$(psql_b -t -A -c "SELECT count(*) FROM test_items WHERE label = 'updated';")
[ "$COUNT" = "0" ] && pass "DELETE replication" || fail "DELETE replication (got count=$COUNT)"
PRE_EXISTING_STILL_INTACT=$(psql_b -t -A -c "SELECT count(*) FROM test_items WHERE id IN (1, 2);")
[ "$PRE_EXISTING_STILL_INTACT" = "2" ] && pass "pre-existing rows untouched by unrelated DELETE" || fail "pre-existing rows affected by unrelated DELETE (got $PRE_EXISTING_STILL_INTACT)"

echo "--- schema-parity: expect PASS before drift ---"
if node "$REPL_DIR/schema-parity.mjs" --source="$PG_A_URL" --target="$PG_B_URL" >/dev/null 2>&1; then
  pass "schema-parity reports parity before drift"
else
  fail "schema-parity reported drift when none expected"
fi

echo "--- inducing source-only DDL drift ---"
psql_a -c "ALTER TABLE test_items ADD COLUMN note text;"

echo "--- schema-parity: expect FAIL (drift detected) ---"
if node "$REPL_DIR/schema-parity.mjs" --source="$PG_A_URL" --target="$PG_B_URL" >/dev/null 2>&1; then
  fail "schema-parity did not detect induced DDL drift"
else
  pass "schema-parity correctly detected DDL drift"
fi

echo "--- applying same DDL to pg-b (logical replication does not carry DDL) ---"
psql_b -c "ALTER TABLE test_items ADD COLUMN note text;"

echo "--- schema-parity: expect PASS again ---"
if node "$REPL_DIR/schema-parity.mjs" --source="$PG_A_URL" --target="$PG_B_URL" >/dev/null 2>&1; then
  pass "schema-parity reports parity after matching DDL applied"
else
  fail "schema-parity still reports drift after matching DDL applied"
fi

echo "--- demonstrating sequence lag (source keeps writing; target sequence is stale) ---"
psql_a -c "INSERT INTO test_items (label) VALUES ('a'), ('b'), ('c');"
psql_b -c "SELECT setval('test_items_id_seq', 1, false);" >/dev/null

echo "--- freeze (no-op locally — no app layer here), capture barrier, wait-for-barrier ---"
# Real cutover order (matches RUNBOOK-SEASON-END.md): freeze -> drain -> WAL
# barrier proven APPLIED -> schema parity -> sync-sequences -> teardown.
# sync-sequences must run AFTER the barrier is confirmed applied, never
# before it — running it earlier reads a source sequence state that does not
# yet account for rows still in flight, so the target sequence can be set
# below an ID that arrives moments later, causing a PK collision on the very
# next promoted write. This ordering bug was caught by this local test.
psql_a -c "INSERT INTO test_items (label) VALUES ('barrier-sentinel');"
if node "$REPL_DIR/wait-for-barrier.mjs" --publisher="$PG_A_URL" --subscriber="$PG_B_URL" --timeout-ms=15000 >/tmp/barrier.json 2>&1; then
  pass "wait-for-barrier confirmed applied within timeout"
else
  fail "wait-for-barrier did not confirm within timeout"
  cat /tmp/barrier.json
fi

echo "--- sync-sequences --dry-run (only after barrier confirmed applied) ---"
if node "$REPL_DIR/sync-sequences.mjs" --source="$PG_A_URL" --target="$PG_B_URL" --dry-run >/tmp/sync-dry-run.json 2>&1; then
  pass "sync-sequences --dry-run succeeded"
  cat /tmp/sync-dry-run.json
else
  fail "sync-sequences --dry-run failed unexpectedly"
  cat /tmp/sync-dry-run.json
fi

echo "--- sync-sequences --apply ---"
if node "$REPL_DIR/sync-sequences.mjs" --source="$PG_A_URL" --target="$PG_B_URL" --apply >/tmp/sync-apply.json 2>&1; then
  pass "sync-sequences --apply succeeded"
else
  fail "sync-sequences --apply failed"
  cat /tmp/sync-apply.json
fi

echo "--- controlled subscription teardown (only now is it safe to write directly on pg-b) ---"
psql_b -c "DROP SUBSCRIPTION tapiz_test_subscription;"
psql_a -c "DROP PUBLICATION tapiz_test_publication;"

echo "--- verify target INSERT after promotion produces a valid new id, no PK collision ---"
NEW_ID=$(psql_b -t -A -c "INSERT INTO test_items (label) VALUES ('post-sync') RETURNING id;")
DUPLICATES=$(psql_b -t -A -c "SELECT count(*) FROM (SELECT id, count(*) c FROM test_items GROUP BY id HAVING count(*) > 1) x;")
[ "$DUPLICATES" = "0" ] && pass "target INSERT after promotion: no duplicate PK (new id=$NEW_ID)" || fail "duplicate PK detected after promotion"
REMAINING_SLOTS=$(psql_a -t -A -c "SELECT count(*) FROM pg_replication_slots;")
[ "$REMAINING_SLOTS" = "0" ] && pass "no orphaned replication slot after teardown" || fail "orphaned replication slot remains (count=$REMAINING_SLOTS)"

echo ""
echo "=== RESULTS: $PASS passed, $FAIL failed ==="
[ "$FAIL" -eq 0 ]
