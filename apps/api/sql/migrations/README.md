# Migrations

Applied by hand against production. There is no migration-state table, so this
file is the record of what is and is not in prod.

Last verified read-only against `pg-odp-ad-sistem` (prod) on **2026-07-28**:
columns and nullability match the Drizzle schema exactly on every table prod
has. The only drift is whole tables, listed below.

| File | Prod status |
| --- | --- |
| `2026-07-26_pre_deploy_prod.sql` | applied |
| `2026-07-26_timetable_deferred.sql` | **intentionally NOT applied** |
| `2026-07-27_autosave_bloat_tuning.sql` | applied |
| `2026-07-27_exam_assigned_slot_at.sql` | applied |

## Do not apply: `2026-07-26_timetable_deferred.sql`

The timetable / rooms / resource-booking feature is disabled in the UI, so its
13 tables stay out of production until the feature actually ships:

`rooms`, `room_equipment`, `room_availability`, `resources`, `resource_bookings`,
`resource_booking_equipment`, `student_groups`, `teacher_availability`,
`timetable_versions`, `timetable_entries`, `timetable_entry_instructors`,
`timetable_change_requests`, `timetable_version_history`

A schema-drift check against prod will flag all 13 as missing. **That is
expected — it is a decision, not an oversight.** Do not run the migration to
make the diff clean. When the feature is ready, run it: it is additive and
`IF NOT EXISTS` throughout, so it is safe to re-run and cannot affect existing
data.

Note that **dev already has these tables** (via `drizzle-kit push`), so dev and
prod legitimately differ here. Dev matching the Drizzle schema is not evidence
that prod should.

## Open gap: `attendance_summaries`

Present in **dev** (created via `drizzle-kit push`, currently 0 rows), missing
in **prod**. Not covered by any file in this folder — the DDL lives in
[`../../RETENTION.md`](../../RETENTION.md) under "DDL for environments".

The rest of that DDL block **is** applied in prod (verified 2026-07-28: the four
`universities.*_retention_months` columns and `idx_quiz_attempts_submitted_at`
all exist) — only the `attendance_summaries` table itself was skipped, so this
is a partially-applied block rather than a wholly forgotten one.

Why it matters:

- `AttendanceBaseRepository` reads it inside a `Promise.all` with no feature
  flag and no fallback, so a query hitting that path fails outright.
- `RetentionService.upsertAttendanceSummaries` writes it (see `RETENTION.md` —
  academic years older than current + previous live only in this table).

Copy the `CREATE TABLE` + three indexes out of `RETENTION.md` into a dated
migration here before those paths run in production.

## Gotcha: prod has three schemas

`public`, `billing`, `cron`. The billing tables (`invoices`, `invoice_lines`,
`invoice_number_seq`) live in `billing`, not `public`. A drift check that scans
only `table_schema = 'public'` will report them as missing; they exist.
