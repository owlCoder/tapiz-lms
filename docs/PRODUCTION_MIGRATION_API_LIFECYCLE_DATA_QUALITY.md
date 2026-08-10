# Production migration runbook: API lifecycle and Data Quality

Canonical migration:

`apps/api/sql/migrations/2026-08-09_api_lifecycle_data_quality.sql`

This migration was applied and verified on the PG dev database, then applied and verified on
production on **2026-08-10**. It is additive: no test fixtures were inserted and no existing rows
were deleted.

## Preflight

Run against the production connection only after confirming the database identity and taking the
normal managed backup/snapshot:

```sql
SELECT current_database(), current_user, inet_server_addr(), version();

SELECT "keyPrefix", count(*)
FROM api_keys
WHERE length("keyPrefix") = 16
GROUP BY "keyPrefix"
HAVING count(*) > 1;
```

The second query must return zero rows. The migration intentionally does not rewrite or delete
legacy 10-character API-key prefixes.

## Apply

Run the canonical file in one transaction using the production secret-managed connection:

```text
BEGIN;
<execute apps/api/sql/migrations/2026-08-09_api_lifecycle_data_quality.sql>
COMMIT;
```

If any statement fails, roll back the transaction and stop the release. Do not substitute the old
timetable migration or run Drizzle push against production.

## Verify

Confirm that these objects exist:

- `api_contract_versions`
- `api_contract_changes`
- `api_change_subscriptions`
- `data_quality_runs`
- `data_quality_exceptions`
- `uq_api_keys_key_prefix_v2`
- `uq_data_quality_running_scope`

Also verify `api_keys."keyPrefix"` has length 16, the Data Quality status check includes `stale`,
and the API audit enum contains the lifecycle/Data Quality actions.

## Release order

1. Apply and verify the migration.
2. Deploy the API commit `c17a7fbcb` or a descendant containing it.
3. Smoke-test `/api/health/live`, `/api/health/ready`, API lifecycle and Data Quality routes.
4. Deploy the regenerated TypeScript/Android SDK consumers and web UI.
5. Monitor failed Data Quality runs, API-key verification errors and DB connection usage.

There is no destructive down migration. The schema additions are backward-compatible with the
legacy API-key verification fallback, so an application rollback should leave the additive schema
in place until the next planned cleanup window.
