# Native MySQL repository review

This review records the final targeted audit of the native MySQL repository changes in this worktree. It does not claim that the wider runtime port is complete or production ready.

## Findings corrected

- Data-quality run creation now uses a locking/current read when resolving a duplicate-key race. A prior consistent read inside a `REPEATABLE READ` transaction could otherwise miss the winning row after the unique-key conflict.
- Remediation idempotency recovery likewise uses a locking/current read, so a transaction that loses the idempotency-key insert race can see the committed winner despite its earlier transaction snapshot.
- Course-design node updates first lock and select the target using both its identifier and owning subject, then retain both predicates on update. This preserves authorization scope if ownership changes while the operation waits for a lock.
- Student index-number casting uses MySQL `CHAR` rather than PostgreSQL `TEXT`.

## Residual review limits

- The parent task is running broader native-driver and synthetic-database checks. This document does not replace those results; runtime compatibility remains contingent on them.
- Raw SQL and repository review was scoped to the migration worktree and assigned files. Other owners are changing schema, pool, cache, and repository areas concurrently, so a final integrated review should re-run typechecking, tests, and the PostgreSQL-syntax/identifier audit against the merged worktree state.
- MySQL isolation and locking behavior depends on the configured transaction isolation level and storage engine. The race recoveries rely on InnoDB unique constraints and locking reads; verify the actual target deployment configuration before relying on them operationally.
- The remediation and data-quality uniqueness guards are schema-backed and must be present in the target schema for the conflict-recovery paths to work. The migration/rehearsal DDL is still subject to separate schema review.
- Arbitrary JSON object keys in generated JSON paths and driver-specific JSON result decoding deserve focused edge-case tests beyond the repository typecheck.
