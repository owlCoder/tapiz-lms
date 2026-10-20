# PostgreSQL porting inventory

This is a source inventory and design note for a future MySQL migration. It does not implement a port, establish MySQL production compatibility, or replace testing against the actual target server and driver. Do not add a fake PostgreSQL-compatible wrapper around MySQL: translate each persistence behavior into an explicit MySQL implementation and preserve the repository/service contracts above it.

The API currently depends on Drizzle ORM `^0.45.2` and `pg` `^8.23.0` (`apps/api/package.json`; the lock resolves Drizzle to 0.45.2). There is no `mysql2` dependency in the API workspace. The installed Drizzle package contains its MySQL core and mysql2 adapter source/types, but those files describe Drizzle's API; they do not prove this application can compile or run with mysql2. Pin and evaluate the intended Drizzle/mysql2/MySQL server versions before designing the actual adapter or migrations.

## Inventory at a glance

A repository-only scan of `apps/api/src/Infrastructure/repositories` found:

| Pattern | Observed use | Migration implication |
|---|---:|---|
| Drizzle `.returning(...)` | 221 callsites in 74 repository files | MySQL Drizzle has no update/delete `returning()` builder methods. Inserts expose `$returningId()` for primary keys only. Return DTOs need explicit, race-safe write patterns. |
| `onConflictDoNothing` / `onConflictDoUpdate` | 27 ORM callsites | Rewrite to MySQL duplicate-key behavior; conflict target semantics differ, and affected-row counts are not PostgreSQL inserted-row results. |
| PostgreSQL `ON CONFLICT` in raw SQL or ORM paths | 38 matches | Review raw SQL as well as Drizzle calls; do not limit a migration to schema and builder changes. |
| Case-insensitive `ilike` searches | 12 callsites, 8 files | Choose matching collation/normalization and wildcard semantics deliberately. |
| Casts / interval fragments (`::int`, `::jsonb`, `INTERVAL`, etc.) | 182 matches across 38 files | Raw SQL has substantial PostgreSQL grammar and type assumptions. |
| Aggregate `FILTER (WHERE ...)` | 60 matches in 5 files | Rewrite each filtered aggregate as `SUM(CASE WHEN ... THEN value ELSE 0 END)` or the equivalent count expression. |
| PostgreSQL array expressions (`ANY`, `ARRAY[...]`) | 25 matches in 8 files | Convert to parameterized `IN` lists or joins/temporary value tables; handle empty lists explicitly. |
| Explicit `FOR UPDATE` | 8 matches in 6 files | Retain the transaction and lock scope; MySQL/InnoDB locking and isolation behavior must be verified. |
| Partial-index declarations | 13 declarations in 11 schema files | MySQL has no direct partial-index equivalent; use nullable generated keys or redesign the invariant and prove it under concurrency. |

Representative raw-query hotspots include `analytics/FacultyAnalyticsRepository.ts`, `billing/InvoiceRepository.ts`, `courseHealth/CourseHealthRepository.ts`, `knowledge/QuizAttemptLifecycleRepository.ts` and `quizAttemptLifecycleHelpers.ts`, `maintenance/RetentionRepository.ts`, `sisSync/SisSyncRepository.ts`, `apiUsage/ApiUsageRepository.ts`, `webhook/WebhookRepository.ts`, `material/MaterialRepository.ts`, and `post/PostRepository.ts`. These are query-heavy and require manual semantic review rather than a token-level cast replacement.

## Writes and response races

Drizzle's installed `mysql-core` declarations expose `onDuplicateKeyUpdate()` and `$returningId()` on inserts. The mysql2 adapter source builds `$returningId()` values from `insertId` through `insertId + affectedRows`, with generated defaults mapped from locally generated values. It does not fetch full inserted rows from the server. The installed MySQL update and delete builders do not expose `returning()`; their internal config fields are not public builder support.

The API uses returned write rows as both existence/race verdicts and response DTO data. There are 221 `returning()` usages, including conditional writes such as `InvoiceRepository.markVoid()` and many updates/deletes that return null when the `WHERE` predicate loses a race. A naive update followed by a separate select can observe a later writer's state or return a row after the caller's conditional update matched nothing. Choose a transaction and lock the target row before checking and mutating, or use a single SQL statement/CTE strategy supported by the target engine. Build the returned DTO from the write's known values only when that preserves the exact response contract. Check affected row semantics in the same transaction; don't infer a successful mutation solely from a subsequent read.

`AttendanceBaseRepository.saveBulk()` is a key `ON CONFLICT DO NOTHING RETURNING` case: it derives the exact `added` and `duplicates` student ID lists from rows actually inserted. MySQL `ON DUPLICATE KEY UPDATE` has no explicit conflict target and affects reported row counts differently for insert, update, and no-op update. Do not replace this with `INSERT IGNORE` plus `affectedRows`. Use an insert strategy that records exactly which input keys were inserted, then derive duplicate IDs reliably under concurrent scanners. Preserve the unique constraint on `(student_id, session_id)` as the final arbiter.

For a single insert, mysql2 `insertId` can identify the generated auto-increment key. For multi-row inserts, `$returningId()`'s implementation synthesizes a range from `insertId` and `affectedRows`; that range is not a general mapping contract when conflict updates/ignored rows, triggers, or allocation gaps affect the write. The API frequently uses `returning()` to fetch generated IDs plus timestamps/defaults and complete row content. Prefer one-row inserts where a generated ID drives follow-up work, or introduce an explicit stable correlation key and select by that key inside the same transaction. For bulk inserts, keep the correlation from each input record to its persisted row; never zip the input list against synthetic consecutive IDs without verified server guarantees.

## SQL dialect rewrites

- **`ILIKE`:** callers in `student/StudentBaseRepository.ts`, `assistant/AssistantRepository.ts`, `subject/SubjectEnrollmentRepository.ts`, `license/LicenseRepository.ts`, `knowledge/questionRepositoryHelpers.ts`, and `billing/InvoiceRepository.ts` perform case-insensitive search. MySQL `LIKE` follows the selected collation. Pick and document a Unicode/case-insensitive collation or store normalized search keys and compare them consistently. Preserve `%` and `_` wildcard behavior and escape user input when it is intended to be literal. Check Serbian Latin/Cyrillic and accented-name behavior with real fixtures.
- **Casts and numeric results:** PostgreSQL casts like `COUNT(*)::int`, `NULL::int`, `value::integer`, and `sum(...)::bigint` occur throughout raw query code. MySQL has `CAST(expr AS SIGNED/UNSIGNED/CHAR/JSON/DATE/DATETIME)` and type behavior differs; avoid mechanical text substitutions. Check mysql2 bigint/decimal results and the API's number/string expectations, including overflow safety.
- **Date arithmetic and series:** `InvoiceRepository.getRevenueAnalytics()` uses `generate_series`, `date_trunc`, `to_char`, and `interval '1 month'`; several repositories calculate TTLs using `now() + seconds * interval '1 second'`. MySQL has no `generate_series`; use a calendar table/recursive CTE or produce the complete month range in application code. Use `DATE_FORMAT`, `DATE_ADD`, and explicit UTC/time-zone handling for equivalents. Test month boundaries, empty months, and DST-independent UTC behavior.
- **Filtered aggregates:** `ApiUsageRepository.ts`, `FacultyAnalyticsRepository.ts`, and `CourseHealthRepository.ts` use `SUM`/`COUNT ... FILTER (WHERE ...)`. Replace with conditional aggregation (`SUM(CASE WHEN predicate THEN value ELSE 0 END)`, `COUNT(CASE WHEN predicate THEN 1 END)`) and check null/zero behavior and distinct-count semantics.
- **Arrays:** `MaterialRepository.ts`, `PostRepository.ts`, and `ScoreDistributionRepository.ts` build PostgreSQL integer arrays and use `= ANY(...)`. For small lists, use Drizzle `inArray` / bound placeholders; for large batches, use a join to a temporary or staging table. Define empty-list behavior and preserve ordering where the SQL `CASE` expression carries it.
- **JSONB:** Drizzle schema and SQL use JSONB casts, operators, and functions: `DeckRepository.ts` uses `->`, `->>`, and `jsonb_array_length`; `CourseHealthRepository.ts` uses `jsonb_array_elements_text`, `@>`, and `jsonb_build_array`; quiz lifecycle and retention code uses JSONB concatenation, aggregation, extraction, and equality. MySQL JSON has different operators, containment semantics, path syntax, and indexing. Port each query to `JSON_EXTRACT`, `JSON_UNQUOTE`, `JSON_LENGTH`, `JSON_CONTAINS`, `JSON_TABLE`, etc. only after confirming null, scalar/array, ordering, and numeric comparison behavior.
- **Regular expressions and null casts:** `FacultyAnalyticsRepository.ts` validates numeric score strings using PostgreSQL `~`; use an explicitly equivalent regex or validated conversion in MySQL and handle malformed values without query failure. `LoginCandidateRepository.ts` unions role-shaped records with `NULL::int` and `NULL::boolean`; cast nulls explicitly to compatible MySQL types so union column types remain stable.

## Locks, uniqueness, and billing numbers

The API uses explicit row locks in course-design mutation (`CourseDesignRepository.ts`), exam registration/seat paths (`ExamRepository.ts`), quota allocation (`DepartmentQuotaRepository.ts`), resource booking (`ResourceBookingRepository.ts`), and queue claims (`WebhookRepository.ts` and `DataQualityRemediationRepository.ts`, both using `FOR UPDATE SKIP LOCKED`). The SQL statements are transaction-sensitive. Drizzle MySQL's `.for("update")` and `skip locked` support in the installed source is a syntax surface only: confirm it against the selected MySQL version, isolation level, index plan, and transaction boundaries. Preserve the lock order and skip-locked job-claim atomicity; don't move claims into a select-then-update sequence.

Billing is especially sensitive. `billing.schema.ts` places invoices and `invoice_number_seq` in the PostgreSQL `billing` schema. MySQL table names are qualified by database, so the deployment/migration model must map this namespace deliberately. `InvoiceRepository.nextSeq()` uses an upsert on `(year)` to atomically increment `last_seq` and reads the new value via `RETURNING`; invoice issuance and credit-note creation run this with invoice and line writes inside a transaction. The invariant is gap-free, unique per-year numbering, not merely a unique display value. A port must update/lock the per-year counter and create the numbered invoice atomically, including first-row initialization races, rollback behavior, and concurrent issuers. A native auto-increment sequence is not equivalent because numbers must be per-year and gap-free.

PostgreSQL partial indexes appear in:

- `billing.schema.ts`: unique invoice number only where `number IS NOT NULL`.
- `draft.schema.ts`: separate uniqueness for null/non-null entity IDs.
- `form.schema.ts`: response uniqueness only when `studentId IS NOT NULL`.
- `deck.schema.ts`: separate partial uniqueness for non-null deck and folder IDs.
- `apiKey.schema.ts`: uniqueness only for 16-character key prefixes (legacy prefixes may be shorter).
- `apiUsage.schema.ts`: unacknowledged-alert lookup index.
- `knowledge.schema.ts`: one active (unsubmitted) attempt per quiz/student.
- `contentLibrary.schema.ts`: active taxonomy uniqueness on normalized name.
- `sisSync.schema.ts`, `webhook.schema.ts`, and `dataQuality.schema.ts`: one queued/running connector/job/outbox/scan state row depending on status predicates.

For unique partial rules, generated nullable columns can sometimes encode the predicate so MySQL's multiple-NULL unique-key behavior leaves excluded rows unconstrained. For example, an active-attempt marker can be `CASE WHEN submitted_at IS NULL THEN 1 ELSE NULL END`, then be included in a unique `(quiz_id, student_id, marker)` index. This is only a candidate design: verify generated-column/index restrictions, NULL semantics, soft-delete transitions, existing duplicates, and concurrent writes. For taxonomy normalization, a stored normalized column may be needed. Non-unique partial indexes may require a broader composite index or a separate active-row table; measure the write and query tradeoff.

Session identity includes a unique key over `(subject_id, assistant_id, sessionNumber, sessionType)` in `subject.schema.ts`, plus attendance uniqueness on `(student_id, session_id)`. Keep these exact identity constraints and their case/type/date rules when changing schema. Session reporting also treats `lastOpenedAt` as the actual class occurrence signal in `AttendanceHeatmapRepository.ts`; substituting `createdAt` changes results.

## Pooling, serverless, and shutdown

The current connection lifecycle is purpose-built around `pg.Pool`: `Infrastructure/db/index.ts` uses a default pool size of one for Vercel, with a configurable larger pool for long-running containers, and `api/index.ts` releases idle pool clients before sending every response because Vercel freezes warm instances. Background tasks invoke the same release hook; `src/index.ts` stops listeners/workers, drains tasks, then calls `pool.end()` on SIGTERM/SIGINT. These behaviors are backed by comments and tests in the source tree; they are not generic driver settings.

Do not translate `pool.end()` or the private `_idle`/`_remove` access directly to a different pool. Determine the selected MySQL pool's checkout/release and serverless freeze semantics; implement an explicit lifecycle that does not close in-flight transactions and does not strand connections in frozen instances. Preserve graceful process shutdown ordering and the connection budget across warm instances. Verify with the actual deployment adapter, burst/concurrency tests, and the selected proxy/pool mode.

## Suggested porting sequence

1. Pin MySQL server, mysql2, Drizzle, and migration-tool versions; add a disposable local test database and baseline connection/transaction limits.
2. Port schema constraints first, including generated keys that replace partial indexes, session/attendance uniqueness, JSON storage, foreign keys, and the `billing` namespace mapping.
3. Port write semantics (`returning`, duplicate arbitration, idempotent upserts, billing counters, locks) before adapting response mappers.
4. Translate raw SQL feature-by-feature and compare old/new query outputs on synthetic fixtures for empty, boundary, duplicate, and concurrent cases.
5. Exercise serverless pool lifecycle and queue/attendance hot paths under load before considering runtime cutover.
