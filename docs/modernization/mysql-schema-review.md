# Native MySQL schema review

Offline comparison of the native Drizzle schema with the frozen PostgreSQL metadata in `schema-inventory.json`. This review reads schema definitions only; it does not inspect data or connect to a database.

## Coverage and equivalent behavior

- All 126 frozen tables have a native MySQL table definition, including the three billing tables. Billing's former `billing` namespace is represented by `billing_invoices`, `billing_invoice_lines`, and `billing_invoice_number_seq` in the LMS database.
- Every frozen source column is present. Nullability and default-presence match the inventory. PostgreSQL enum value sets also match their native MySQL enums.
- The partial/expression unique constraints have explicit MySQL equivalents: generated nullable guards or normalized/scope columns are used for API key prefixes, content drafts, data-quality scopes, active quiz attempts, active SIS runs, student enrollment keys, and active content taxonomies. Nullable multi-column uniques for deck shares and form responses preserve the source's multiple-NULL behavior. Billing invoice numbers use a plain unique key; MySQL allows multiple `NULL`s, matching the source `IS NOT NULL` predicate.
- The root-reported MySQL-specific translations are visible in the schema: virtual scope columns for data-quality unique indexes, a virtual exam draft-finalizer guard plus date check, the academic-calendar `REGEXP` check, and corrected draft default expression. The generated-column guards are intentional additions, not migrated business fields.

## Differences to retain and validate

- **Bounded strings:** `faculty_managers.email` and `super_admins.email` are PostgreSQL `text` and MySQL `VARCHAR(320)`; `webauthn_credentials.credential_id` is PostgreSQL `text` and MySQL `VARCHAR(768)`. `assistants.email` and `students.email` expand from `VARCHAR(150)` to `VARCHAR(320)`. Keep the corresponding write validation in place and ensure any preflight rejects values over the target bounds before import.
- **Production FK overrides:** native schema adds the production-backed FKs `assistants.universityId/facultyId/departmentId/chairId`, `students.universityId/facultyId`, and `faculty_managers.faculty_id`. These are seven intentional constraints beyond the frozen source inventory.
- **Delete actions:** `score_sheets.subject_id` is `CASCADE` in native MySQL, reflecting the production constraint although the frozen inventory records no action. `course_designs.draft_assistant_id` is `RESTRICT` instead of source `SET NULL`; the source all-or-none draft check makes a standalone nulling update invalid already, so RESTRICT preserves that deletion behavior. Keep these production-specific decisions documented with the migration.
- **BIGINT runtime precision:** native 64-bit integer columns are frequently declared with Drizzle `mode: "number"`, including storage quotas/usage, WebAuthn counters, API usage counters, and billing minor-unit amounts. MySQL stores these values losslessly, but JavaScript numbers cannot represent every signed 64-bit integer. Ensure runtime bounds or string/BigInt handling prevents silent rounding for values beyond `Number.MAX_SAFE_INTEGER`; migration verification alone does not protect subsequent application reads and writes.
- **Text collation:** schema definitions do not declare explicit collations. MySQL's database/server default therefore controls equality for indexed text, while PostgreSQL text equality is case-sensitive. Confirm the deployed database collation and make indexed identifiers use an explicit case-sensitive collation where source equality must be preserved. `faculty_content_taxonomies.normalized_name` is particularly sensitive: its generated `LOWER(TRIM(name))` and unique key should be checked for accent/collation equivalence with PostgreSQL `lower(btrim(name))`.
- **Timezone representation:** PostgreSQL `timestamp with time zone` is represented by MySQL `DATETIME(6)`. This is equivalent only under the runtime's UTC convention; retain UTC conversion and microsecond-preserving handling on every read/write path.

## Follow-up checks

1. Keep preflight checks for the three narrowed string fields and test rejection before writing any target rows.
2. Set or verify an explicit MySQL collation policy for unique/indexed text and test case/accent variants against PostgreSQL semantics.
3. Audit BIGINT consumers for safe-number bounds or switch large-value paths to strings/BigInt before relying on runtime equality or arithmetic.
4. Keep MySQL 8.0.16+ as the minimum if correctness depends on enforced `CHECK` constraints; verify the deployed version and SQL mode before rollout.

The comparison found no omitted tables or source columns. It did not inspect historical values, so string-bound and collation compatibility still require the planned source preflight.
