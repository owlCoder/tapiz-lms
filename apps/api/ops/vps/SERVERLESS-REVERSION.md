# Returning Tapiz to serverless

The VPS deployment assets do not remove Vercel compatibility. Keep this file
and `apps/api/vercel.json` in version control while the VPS is the production
target, so a future agent can plan a return without rediscovering the runtime
constraints.

## What changes

1. Provision external PostgreSQL and Valkey with enough connection capacity and
   backups. A local VPS PostgreSQL/Valkey volume cannot be used by Vercel.
2. Point the Vercel production environment at those external endpoints. Do not
   copy secrets into repository files or run an environment pull that writes
   local `.env` files.
3. Set `DB_POOL_MAX=1` per serverless instance and retain connection/query
   timeouts. Serverless instances multiply pools during bursts.
4. Disable in-process workers. Re-enable authenticated external cron jobs for
   attendance/quiz flush recovery and every business cadence.
5. Keep `waitUntil` for non-critical work, but await every write that must
   survive the response. A serverless invocation can freeze immediately after
   responding.
6. Re-run login, refresh, QR scan, quiz, WebAuthn, SSO callback and scheduler
   tests against a preview deployment. Only then move DNS/API routing.

## Code properties that must survive both targets

- Atomic Valkey Lua scan/dedup logic and bounded batch flushes.
- Idempotent cron endpoints protected by `CRON_SECRET`.
- PostgreSQL timeouts, short transactions and indexed hot paths.
- No reliance on process memory or an interval as the only durable scheduler.
- The server entrypoint's graceful shutdown remains harmless on Vercel and is
  required on a VPS.
- `DISABLE_BACKGROUND_WORKERS` (already read in `index.ts`) must stay a plain
  env-gated boolean check, not something that assumes a particular number of
  running replicas or lanes — burst mode's `auth-api-1`/`auth-api-2`/
  `scan-api`/`general-api`/`worker` split and the single-process serverless
  target both rely on the same flag meaning the same thing.

## If reverting FROM burst mode specifically

Burst mode (`auth-api-1` + `auth-api-2` + `scan-api` + `general-api` +
`worker` + `pgbouncer` + `scheduler`, see ARCHITECTURE.md) is itself a
VPS-only capacity mode, not a separate deployment target from the
single-process VPS baseline. Reverting from burst mode to
serverless follows the same steps below as reverting from the single-process
baseline — there is no separate "burst → serverless" path. The one thing worth
re-checking: PgBouncer's transaction-pool-mode constraints (no session state,
no temp tables) do not apply to serverless's own `DB_POOL_MAX=1` direct
connection, so code written defensively for PgBouncer compatibility remains
correct, just unnecessary, under serverless.

## Data move back

Quiesce VPS writes, flush attendance and quiz buffers, take a logical PostgreSQL
dump plus a Valkey export, restore them to the managed services, validate
critical counts/sequences/locks, then change Vercel configuration. Retain the
VPS database read-only for rollback until the serverless deployment is proven.

Do not treat this as an emergency switch. Its decisive risks are external
connection limits, scheduler continuity and the loss of persistent process
state—not the API route code itself.
