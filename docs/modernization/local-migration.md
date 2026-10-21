# Local MySQL rehearsal

Two local databases in the `ops/local-mysql` Docker stack:

- `tapiz_local`: a verified snapshot of the production copy scope, written only by
  `selectiveCopy.ts` with the core rehearsal DDL (no defaults, not the app schema).
- `tapiz_app`: the runtime database the local API uses, built from all versioned
  migrations by `seedLocalApp.ts` and filled from `tapiz_local`.

The destination tools refuse anything but the dedicated container (checked by
compose project, service, network, database, user, MySQL 8.4, strict SQL mode and
FK enforcement). They never accept a remote destination; production loading is
`productionLoad.ts` (see [README.md](README.md)).

## Refresh from production

```sh
node_modules/.bin/tsx apps/api/scripts/modernization/resetLocalMysql.ts
node_modules/.bin/tsx apps/api/scripts/modernization/selectiveCopy.ts \
  --source-env /private/source.env --allow-privileged-readonly \
  --report /private/new-rehearsal-report.json
npm run local:seed --workspace=apps/api
```

`selectiveCopy.ts` reads one consistent snapshot (pages of 500, 5-second
statements, 30-second budget, 32 MiB / 50,000 rows per table), closes the source
connection, inserts in one transaction with FK checks on, then compares every
column of every row and runs both application formula evaluators on source and
target. Unsupported numbers, oversized indexed values, unknown columns and
duplicate keys fail before any write.

`resetLocalMysql.ts` takes no source arguments. It checks the marker and an exact
table allowlist and drops only rehearsal tables. `local:seed --reset` rebuilds
`tapiz_app` the same way and clears the local API cache prefix.

## Known behaviour

There are 157 differences between the API and web formula evaluators. They are
identical before and after copying, so the copy preserves behaviour; unifying the
evaluators is a separate grading decision that must not rewrite stored points.
