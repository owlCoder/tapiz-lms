# Logical replication toolkit (VPS ⇄ Aiven warm replica)

Small, framework-free scripts supporting the seasonal VPS-authoritative period:
VPS PostgreSQL is the publisher, Aiven production PostgreSQL is the
subscriber, kept as a warm logical replica so switching back to serverless at
season end is a controlled, verified promotion rather than a cold migration.
See [../SEASONAL-RUNTIME-SWITCHING.md](../SEASONAL-RUNTIME-SWITCHING.md) and
the two `RUNBOOK-SEASON-*.md` files for how these scripts are used in context.

## Critical disclaimer

**`local-test/` proves standard PostgreSQL `CREATE SUBSCRIPTION` mechanics
only.** It does NOT exercise or validate Aiven's `aiven_extras`-based
subscription procedure, which is materially different (Aiven's managed
service requires using `aiven_extras` extension functions instead of raw
`CREATE SUBSCRIPTION` for the subscriber side in some configurations). See
[subscriber-aiven.md](subscriber-aiven.md) for the real Aiven procedure and its
own preflight requirements — a passing local test does not mean the real Aiven
pairing works, and must never be described as if it does.

## Files

| File | Responsibility |
|---|---|
| [publisher-setup.sql](publisher-setup.sql) | One-time SQL run on VPS PostgreSQL when it becomes the season's publisher. Creates the dedicated publication, grants the replication role. |
| [subscriber-aiven.md](subscriber-aiven.md) | Real Aiven subscriber procedure (`aiven_extras`) plus the mandatory manual preflight. Never executed against real Aiven as part of any automated task. |
| [replication-status.mjs](replication-status.mjs) | Reports publisher/subscriber replication state and lag. |
| [schema-parity.mjs](schema-parity.mjs) | Diffs schema between publisher and subscriber; non-zero exit on drift. Logical replication does not replicate DDL — this is how drift is caught. |
| [sync-sequences.mjs](sync-sequences.mjs) | Copies real sequence state (not an arbitrary MAX+increment) from source to target after a promotion, with dual source/target sanity checks against `MAX(id)`. |
| [wait-for-barrier.mjs](wait-for-barrier.mjs) | Captures a WAL barrier and waits until **both** hold on the subscriber: the apply worker has reached that LSN (`pg_stat_subscription.latest_end_lsn`, proving **applied**, not merely received), **and** every table in `pg_subscription_rel` reports `srsubstate` `r`/`s` (proving each table's initial tablesync has actually finished). Checking only the LSN is not sufficient — a table with pre-existing rows can still be mid-initial-copy while the subscription's overall WAL position has already passed the barrier; this exact gap was found and fixed via the local Docker proof (see the seasonal-cutover task's final report). |
| `local-test/` | Disposable two-container local integration test proving the toolkit's mechanics end to end (INSERT/UPDATE/DELETE replication, DDL-drift detection, sequence sync, barrier + tablesync-completion wait, clean subscription teardown). |
| [INBOUND-CALLBACK-AUDIT.md](INBOUND-CALLBACK-AUDIT.md) | What OAuth/SSO/webhook configuration (spoke-side, not this repo) needs updating during a real cutover so it points at the currently-authoritative runtime. |

## Version note

`local-test/` uses `postgres:18.4` for both containers — this is a **test-only
version choice**, not a claim that real Aiven production PostgreSQL runs the
same major version. The real Aiven target's version must be independently
verified against the real VPS publisher version before any real activation —
see [subscriber-aiven.md](subscriber-aiven.md)'s preflight section.

## Publication scope

No TRUNCATE usage and no unlogged tables were found anywhere in this
codebase's repositories/services as of this writing (grepped across
`src/Infrastructure/repositories` and `src/Infrastructure/db/schema`) — this
simplifies the publication to a straightforward `FOR ALL TABLES` in the
`public` schema. Before a real activation, re-audit:

- Every table has a primary key or otherwise usable `REPLICA IDENTITY` — a
  table receiving UPDATE/DELETE without one will fail to replicate those
  operations and readiness checks must fail loudly, not silently skip it.
- No partitioned tables have been introduced since this audit (none exist
  today).
- The `billing` and `cron` schemas (see `apps/api/CLAUDE.md`'s migrations
  section — prod has three schemas, not just `public`) are considered
  separately: `billing` carries real application state (`invoices`,
  `invoice_lines`, `invoice_number_seq`) and likely needs its own publication
  scope; `cron`'s legacy provider-specific content is explicitly excluded from
  restores elsewhere in this repo and should be excluded here too unless a
  specific reason emerges to include it.
- Re-run the "no TRUNCATE, no unlogged tables" grep before trusting this
  section — it reflects the codebase at the time this toolkit was written, not
  a standing guarantee.
