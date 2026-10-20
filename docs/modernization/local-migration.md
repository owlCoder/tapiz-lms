# Selective local migration rehearsal

The source PostgreSQL remains unchanged. The destination is exclusively the
dedicated Docker MySQL 8.4 container identified by project/service/network,
fixed local database/user, MySQL version, strict SQL mode and FK enforcement.
There is no configurable remote destination in these commands.

The [reviewed rehearsal DDL](core-mysql-rehearsal.sql) creates only the 18
approved tables, with source IDs, signed FK types, conditional student-index
uniqueness, binary Unicode collation and UTC microsecond dates. Defaults are
deliberately omitted: **this schema is not the full application schema**.
The immutable PostgreSQL source metadata is checksum-locked so the coming
runtime MySQL port cannot silently change extraction/conversion semantics.

## Run

From the repository root, with infrastructure running:

```sh
node_modules/.bin/tsx apps/api/scripts/modernization/selectiveCopy.ts \
  --source-env /absolute/private/source.env \
  --report /absolute/private/new-rehearsal-report.json
```

Only for the explicitly authorized existing privileged source role, add
`--allow-privileged-readonly`. Verified TLS, a private source env file,
read-only startup settings and a read-only repeatable snapshot remain mandatory.
Source tables are read sequentially, in pages of 500, with 5-second query limits,
a 30-second snapshot budget and a 32 MiB/50,000-rows-per-table rehearsal cap.
The source connection closes before target writes begin.

The selector follows institution-linked licenses and their explicitly approved
minimum `supersedes_license_id` ancestor chain. It never follows inverse
descendants or unrelated licenses. Historical quizzes/attempts, held sessions,
attendance, gradebook versions, documents/materials/files and logs are not read.
Rows without student links remain included.

The destination must be completely empty. The tool creates a dedicated marker,
initializes reviewed DDL, then inserts the snapshot in one transaction with FK
checks enabled. It compares every column of every row by PK, not just counts.
It runs both real application formula evaluators against source/target rows.
Only table counts, match flags and aggregate formula results are written to the
report. SQL, user data and credentials never appear in process arguments,
temporary dumps, report output or error diagnostics.

Current JSON configuration permits safe integer numbers; unsupported numeric
representations fail before target writes rather than silently rounding.
Indexed admin email and WebAuthn IDs have explicit target bounds; oversized or
nonconforming source values fail before copying. Calendar and date precision,
unknown/missing columns and duplicate PKs also fail closed.

## Reset and repeat

```sh
node_modules/.bin/tsx apps/api/scripts/modernization/resetLocalMysql.ts
# Then repeat selectiveCopy with a new report filename.
```

Reset accepts no source arguments and imports no source connector. It validates
the dedicated local target, its migration marker and an exact table allowlist,
then drops only rehearsal tables in child-first order. It refuses unknown or
unmarked contents. It never disables FKs, deletes volumes, touches MinIO/Valkey
or connects to PostgreSQL. A failed initializer can therefore be safely retried
without broadening deletion scope.

## Verified outcome on 2026-10-20

Two complete runs, with guarded local reset between them, passed. See the
[aggregate verification report](rehearsal-verification-2026-10-20.json).
Both used one consistent source snapshot. All 18 tables match completely:
289 students, 6 assistants, 1 faculty manager, 1 super admin, 3 subjects,
405 enrollments, 8 assistant assignments, institutional hierarchy and 2 required
license rows (one current plus one FK ancestor).

The gradebook contains 3 sheets, 28 columns, 382 rows and 1,106 cells. All
values/settings, nine formula definitions and 1,146 evaluated formula cells
match before/after conversion under each application's evaluator. No source or
target formula references are missing.

There are **157 existing API-versus-web formula output differences**. They
occur equally before and after copying, with zero source→target differences
in either evaluator. Migration preserves existing behavior; unifying those
evaluators is a separate grading-semantics decision that must not rewrite
stored points silently.

This verifies the selective snapshot and conversion tooling, not the complete
runtime migration, new quizzes/documents/attendance or production readiness.
