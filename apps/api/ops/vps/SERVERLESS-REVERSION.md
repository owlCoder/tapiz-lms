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

## Post-cutover cleanup plan (plan only — do not execute yet)

**This section is a plan, written down now so it exists when the day comes —
it is not a to-do list for this task.** Nothing below may be executed until
every precondition in the checklist is met and Danijel has given explicit
approval for this specific cleanup. Until then, the Vercel API entrypoint,
`apps/api/vercel.json`, `@vercel/functions`, the `waitUntil` adapter, every
Vercel-only runtime branch/config/comment, serverless connection-pool mode
(`DB_POOL_MAX=1` per instance), and the GitHub Actions cron workflows all stay
exactly as they are — they are the rollback path for as long as the VPS
cutover is unproven. Removing any of them based on local VPS readiness alone,
before a real successful cutover, is explicitly out of scope and was
corrected earlier in this task specifically because of that risk.

### Preconditions (every one must be true before this cleanup starts)

1. `BACKUP-RESTORE-RUNBOOK.md`'s Pass 2 (final maintenance-window dump) and
   the subsequent DNS cutover have actually completed successfully against
   real production data — not Pass 1's staging rehearsal, and not this
   session's synthetic-seed load tests.
2. The new VPS has been observed stable through **at least one full cadence
   cycle of every scheduled job** listed in `ARCHITECTURE.md`'s "Schedulers
   and GitHub Actions" section (attendance/quiz flush recovery, both digests,
   invoice dunning, license-expiry reminders, retention, billing usage
   snapshots, storage-quota alerts) — i.e. the VPS `scheduler` container has
   actually fired each of these itself, successfully, on its own cadence,
   not just been manually triggered once during a smoke test.
3. **No duplicate-trigger window occurred or is still possible** — the
   GitHub Actions scheduled workflows and the VPS scheduler must not both be
   capable of firing the same job around the same time once this cleanup
   proceeds. Confirm the GitHub workflows have been disabled (not
   deleted yet — see below) before or at the same moment the VPS scheduler
   cadence coverage is confirmed, not left overlapping "just in case."
4. Every critical background job (attendance flush, quiz flush, and anything
   else currently reachable via `waitUntil` or an in-process interval) has
   confirmed VPS-native ownership: either the `worker` container's flush
   timers, or the `scheduler` container's authenticated HTTP calls — not a
   Vercel-only code path with no VPS equivalent.
5. This file (`SERVERLESS-REVERSION.md`) has been updated, at the moment this
   cleanup actually starts, to record the **exact last-verified pre-cleanup
   commit SHA on `dev`** and the exact revert procedure (which files to
   restore, in which order, from that SHA) — so a future agent can undo this
   cleanup without archaeology. This does not exist yet; it is written at
   cleanup time, not now.
6. Explicit approval from Danijel for this specific cleanup, separate from
   the approval that authorized the cutover itself.

### What eventually gets removed (only once every precondition above holds)

- The Vercel serverless entrypoint/adapter code and `apps/api/vercel.json`.
- The `@vercel/functions` dependency and any `waitUntil`-based deferred-work
  pattern, once every caller has a confirmed non-Vercel equivalent (VPS
  worker or scheduler).
- Vercel-only runtime branching, config, and code comments that exist solely
  to keep the code valid under both the Vercel and VPS targets (per
  `apps/api/CLAUDE.md`'s "Runtime constraints" section) — once there is only
  one target, that section's dual-compatibility rules retire along with the
  code they were protecting.
- The serverless connection-pool mode (`DB_POOL_MAX=1` per warm instance,
  documented in this file's "What changes" section above) — once VPS/
  PgBouncer pooling is the only path, the serverless-specific pool-sizing
  rationale no longer applies.
- The GitHub Actions scheduled cron workflow files (`.github/workflows/*.yml`
  cron triggers specifically — `ci.yml` is a code-quality gate and is never
  part of this cleanup, see `ARCHITECTURE.md`'s "Schedulers and GitHub
  Actions" section). Disable before removing, and only remove once
  precondition 2 above has been observed for real, not assumed from the
  cadence list matching on paper.
- Stale Aiven/Vercel *production* wording and config that no longer describes
  reality once the VPS is production — explicitly **not** the Aiven **dev**
  database references or its existing safety guards (`drizzle.config.ts`'s
  production-host refusal, `checkSeedTarget`), which stay untouched
  regardless of this cleanup, since `pg-tapiz-dev` remains a read-only
  reference database independent of where production runs.

### What this plan does not do

- It does not remove, comment out, or weaken any of the above right now.
- It does not assume the VPS cutover will succeed on the first attempt — if
  Pass 2/DNS cutover needs to roll back and retry, this cleanup simply never
  starts until a later, successful attempt satisfies every precondition
  again.
- It does not authorize a tag or push of any kind — tagging the
  last-verified pre-cleanup commit (precondition 5) happens at cleanup time,
  and only on `dev`; pushing anything remains a separate, explicit request
  regardless of this plan's existence.
