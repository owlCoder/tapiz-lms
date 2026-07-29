# Migrations

Applied by hand against production. There is no migration-state table, so this
file is the record of what is and is not in prod.

Last verified against `pg-odp-ad-sistem` (prod) on **2026-07-28**, scanning all
three schemas (`public`, `billing`, `cron`): no missing columns, no nullability
drift, and no unexpected missing tables. The only remaining difference from the
Drizzle schema is the 13 deliberately deferred timetable tables below.

| File | Prod status | Dev status |
| --- | --- | --- |
| `2026-07-26_pre_deploy_prod.sql` | applied | applied |
| `2026-07-26_timetable_deferred.sql` | **intentionally NOT applied** | applied (via `drizzle-kit push`) |
| `2026-07-27_autosave_bloat_tuning.sql` | applied | applied |
| `2026-07-27_exam_assigned_slot_at.sql` | applied | applied |
| `2026-07-28_attendance_summaries.sql` | applied 2026-07-28 | applied |
| `2026-07-28_drop_shared_seen_columns.sql` | applied 2026-07-28 (prod + dev) | applied 2026-07-28 |
| `2026-07-29_invoice_dunning.sql` | **PENDING — blocks deploy** | applied 2026-07-29 |
| `2026-07-29_document_templates.sql` | **PENDING** | applied 2026-07-29 |
| `2026-07-29_webauthn_credentials.sql` | **PENDING** | applied 2026-07-29 |
| `2026-07-29_login_events.sql` | **PENDING** | applied 2026-07-29 |
| `2026-07-29_refresh_tokens.sql` | **PENDING** | applied 2026-07-29 |

## Pending on prod: the five 2026-07-29 migrations

All five were applied to **dev only** on 2026-07-29, by explicit decision: prod gets
them when the current feature batch is finished, not before.

`2026-07-29_invoice_dunning.sql` **gates the deploy.** The invoice row mapper reads
`dunning_stage` and `dunning_last_sent_at`, so shipping the code without it breaks
*every* invoice read, not just the reminder cron. Apply it before or with that deploy.

All five are additive and `IF NOT EXISTS` throughout, so applying them to prod is safe to
re-run and cannot affect existing rows. Existing invoices default to `dunning_stage = 0`,
which means no historical invoice is retroactively pulled into the reminder schedule.

`2026-07-29_refresh_tokens.sql` does **not** gate its deploy either. `RefreshTokenService` takes
the repository as an optional dependency and falls back to the previous stateless behavior when the
table is absent, so shipping the code first means "no rotation yet", not "every refresh fails".
Until it is applied, a stolen refresh token stays valid for its full lifetime, which is exactly the
status quo before #158 rather than a regression.

`2026-07-29_login_events.sql` does **not** gate its deploy. Shipping the code first only
means an empty history, and an account with no history is never flagged, so the effect is
silence rather than a wave of false alerts. Apply it whenever convenient.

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

## Closed 2026-07-28: `attendance_summaries`

Was missing from prod while present in dev. The DDL had lived only in
[`../../RETENTION.md`](../../RETENTION.md) ("DDL for environments") — the rest of
that block was applied to prod but the `CREATE TABLE` itself had been skipped,
so it was a partially-applied block rather than a forgotten one.

Now extracted into `2026-07-28_attendance_summaries.sql` and applied to prod
(table + 3 indexes + 2 FK cascades verified, 0 rows). Keep the migration file as
the canonical source; `RETENTION.md`'s copy is documentation of the retention
design, not the thing you run.

This mattered because `AttendanceBaseRepository` reads the table inside a
`Promise.all` with no feature flag or fallback, and
`RetentionService.upsertAttendanceSummaries` writes it.

## Pending: `2026-07-29_document_templates.sql`

**Not yet applied to prod.** Creates `document_templates` for the faculty
"save as template" feature (proposal #171).

Apply it before or together with the deploy that ships the feature:
`DocumentTemplateRepository` reads and writes the table unconditionally, so the
template gallery's faculty section errors without it. The file is additive and
`IF NOT EXISTS` throughout, so applying it early is harmless.

Two deliberate choices, both explained in the file's header: `faculty_id` is a
bare integer (not an FK) because faculties are control-plane data and documents
are tenant data, and `created_by` is `ON DELETE SET NULL` so a template survives
its author's account being removed.

## Pending: `2026-07-29_invoice_dunning.sql`

**Not yet applied to prod.** Adds `dunning_stage` / `dunning_last_sent_at` to
`billing.invoices` plus a partial index, for overdue-invoice reminders
(proposal #163).

Apply it before or together with the deploy that ships the feature:
`InvoiceRepository`'s row mapper reads both columns and
`findOverdueForDunning`/`advanceDunningStage` query them, so every invoice read
breaks without it — not just the reminder job. The file is additive and
`IF NOT EXISTS` throughout, so applying it early is harmless.

`dunning_stage` is a counter rather than a "last reminded at" timestamp on
purpose: reminders follow a fixed 7/14/30-day schedule and each level must go
out exactly once, so re-running the cron the same day must be a no-op. The
service advances the stage conditionally (`WHERE dunning_stage = <expected>
AND status = 'issued' AND paid_at IS NULL`), which is what makes overlapping
runs and a payment landing mid-send safe.

## Gotcha: prod has three schemas

`public`, `billing`, `cron`. The billing tables (`invoices`, `invoice_lines`,
`invoice_number_seq`) live in `billing`, not `public`. A drift check that scans
only `table_schema = 'public'` will report them as missing; they exist.
