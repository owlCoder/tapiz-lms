# Aiven subscriber setup (real procedure — NOT EXECUTED)

**NOT EXECUTED. This procedure has not been run against a real Aiven instance
as part of any task in this repository.** It documents the real, current
Aiven-supported way to make Aiven PostgreSQL a logical replication subscriber
of the VPS publisher, for use during a reviewed
[RUNBOOK-SEASON-START.md](../RUNBOOK-SEASON-START.md) execution.

`local-test/`'s local integration test uses standard PostgreSQL
`CREATE SUBSCRIPTION` as a stand-in — it proves the generic replication
mechanics work, but does **not** validate anything Aiven-specific below.

## Aiven logical replication preflight (manual, mandatory before real activation)

Every item here must be independently confirmed against the real Aiven
service and the real VPS PostgreSQL before creating a real subscription. None
of this is confirmed by local Docker testing.

1. **Aiven plan/service capability** — confirm the specific Aiven PostgreSQL
   plan actually supports logical subscription configuration (not all tiers
   do, or may cap `max_replication_slots`/`max_wal_senders` differently than
   this repo's local defaults).
2. **PostgreSQL version compatibility** — confirm the real Aiven target's
   major version, and confirm it is the same as or newer than the real VPS
   publisher version. Do not assume `postgres:18.4` (this toolkit's local test
   version) is what real Aiven production runs — if the versions differ in an
   unsupported direction, that combination must be explicitly confirmed
   supported by Aiven's documentation before proceeding, not assumed.
3. **`aiven_extras` availability** — confirm the extension is available on the
   target Aiven plan, and confirm the exact function signatures it exposes
   for subscription management (Aiven's managed service restricts or replaces
   some standard PostgreSQL replication DDL with `aiven_extras` functions).
4. **Extensions/types/functions/roles/grants** — confirm every extension,
   custom type, function, role, and grant this application's schema depends
   on exists and matches on the Aiven side before the subscription is created.
5. **Trigger behavior audit** — for every trigger in the schema, determine
   whether it must fire on the subscriber for a replicated write (i.e. it
   performs logic replication itself does not cover) or would incorrectly
   double-apply logic that replication already handles. Do not enable all
   triggers on the subscriber by default without this audit.
6. **Network reachability: Aiven → VPS** — confirm TLS is available/required,
   confirm the exact firewall and `pg_hba.conf` scope needed. VPS PostgreSQL's
   port must NOT be publicly open by default (`docker-compose.yml` keeps it on
   the private Docker network only). If real Aiven connectivity requires
   exposing the port, that exposure must be an explicit, narrowly-scoped,
   separately-reviewed override — never a default `0.0.0.0:5432`.
7. **Replication user privileges** — the dedicated role
   (`publisher-setup.sql`'s `tapiz_replicator`) must have exactly LOGIN,
   REPLICATION, and the publication-level access needed — nothing broader.
   Re-audit this if new tables/grants are added later.
8. **WAL-slot invalidation and recovery policy** — if `max_slot_wal_keep_size`
   (see `docker-compose.yml`'s postgres command block) is exceeded because the
   subscriber falls behind or disconnects for too long, the slot is
   invalidated. The documented recovery is:
   1. STOP — do not attempt to resume from the old LSN.
   2. Reseed the subscriber from a fresh, consistent snapshot of the
      publisher (same procedure as the initial `pg_dump`/restore in
      `RUNBOOK-SEASON-START.md`).
   3. Recreate the subscription from that fresh snapshot with `copy_data=false`.

   There is no automated recovery for an invalidated slot in this toolkit —
   this is a deliberate manual gate, not a missing feature.

## Real subscription procedure (outline — fill in exact Aiven syntax at activation time)

This is the shape of the real procedure; the exact `aiven_extras` function
calls must be taken from Aiven's current documentation at activation time,
since managed-service APIs can change between when this is written and when
it is actually used.

1. Complete the preflight above in full.
2. On the VPS (publisher), run `publisher-setup.sql` if not already done for
   this season.
3. On Aiven (subscriber), using the current Aiven-supported procedure
   (`aiven_extras` functions, not raw `CREATE SUBSCRIPTION`, if that is what
   the target plan requires): create the subscription pointing at the VPS
   publisher, using `copy_data=false` — both sides were seeded from the same
   consistent snapshot immediately before this step in
   `RUNBOOK-SEASON-START.md`, so an initial copy would be redundant and
   incorrect.
4. Verify subscription health via `replication-status.mjs --role=subscriber`.
5. Proceed with the remaining `RUNBOOK-SEASON-START.md` steps.
