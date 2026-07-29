# QA brief — Wave 2 features (#2, #14, #52, #54, #71)

**For a fresh session.** Written 2026-07-30. Delete this file once the review is done and the
findings are either fixed or recorded.

Wave 2 of the round-1 feature list (`_local/reference/lms-feature-proposals-200.md`). Five items,
built by four parallel agents, **reviewed only by the session that commissioned them** — that is
the reason this brief exists. Nobody has looked at this code with fresh eyes.

## State of the tree

| Fact | Value |
|---|---|
| Branch | `dev` (`tapiz-lms`), `main` (`tapiz-services`) |
| Committed? | **No.** Everything is uncommitted working-tree changes. |
| Pushed? | No. `main` in `tapiz-lms` deliberately still lags — production merge is on hold. |
| API tests | **1330 pass / 0 fail** (baseline before Wave 2: 1164) |
| API typecheck | clean |
| Web typecheck / lint / `audit:locales` / `audit:cycles` / `audit:plan-catalog` / `audit:dead` | clean |
| `audit:font-scale` | **1 failure, not from Wave 2** — see "Known open items" |
| `tapiz-services/mail` typecheck | clean |

**There is unrelated uncommitted work in the tree**: the user is rewriting the settings
dialog/side-panel (`apps/web/src/features/settings/`, `apps/web/src/pages/settings/`,
`apps/web/src/shared/components/ui/modals/`, `apps/web/src/shared/components/shared/`,
`apps/web/vite.config.ts`). **Do not review, refactor, or commit those files** — they are
mid-refactor and not part of Wave 2. Verified: no Wave 2 feature code was written into any of them.

## Migrations

**Four migrations, applied to the DEV database only (`pg-tapiz-dev-…`), verified 2026-07-30.**
Production is deliberately untouched. Do not apply anything to prod during QA.

| File | Prod | Gates |
|---|---|---|
| `2026-07-29_subject_qr_rotate_interval.sql` | PENDING | **deploy** — the subject row mapper reads the column |
| `2026-07-29_quiz_team_windows.sql` | PENDING | feature only |
| `2026-07-29_published_flashcard_sets.sql` | PENDING | feature only |
| `2026-07-29_digest_cadence.sql` | PENDING | feature only |

Also still pending on prod from the previous batch: `2026-07-29_feature_batch.sql`, **two of whose
sections gate the deploy** (`billing.invoices` dunning columns and `refresh_tokens`). See
`apps/api/sql/migrations/README.md`.

Dev-verified after applying: all 3 new tables exist, `subjects.qrRotateIntervalSec` and
`assistants/students.digestCadence` exist, and the `digestCadence` backfill has **0 mismatches**
(no assistant with `weeklyDigestEmailEnabled = TRUE` is on a cadence other than `'weekly'`).

## How to run

```bash
cd tapiz-lms

npm run typecheck --workspace=apps/api
npm test --workspace=apps/api            # expect 1330 pass / 0 fail
npm run typecheck --workspace=apps/web
npm run lint --workspace=apps/web
npm run audit:locales --workspace=apps/web
npm run audit:cycles --workspace=apps/web
npm run audit:font-scale --workspace=apps/web
npm run audit:dead --workspace=apps/web
npm run audit:plan-catalog --workspace=apps/web

cd ../tapiz-services/mail && npx tsc --noEmit
```

Two environment gotchas that will waste your time otherwise:

* **The API suite deliberately asserts that bad response shapes are rejected, so a fully passing run
  still prints ZodError noise.** Trust the exit code and the `pass`/`fail` counts. To find genuine
  failures: `npm test --workspace=apps/api 2>&1 | grep '^✖'`.
* **`npm run lint --workspace=apps/web` intermittently dies with `MODULE_NOT_FOUND` for eslint.**
  The root install loses files. `npm install` from `tapiz-lms/` repairs it; `package-lock.json` is
  not modified. It is environmental, not a code failure. `npm run typecheck --workspace=apps/web`
  has flaked the same way once — re-run, or run `npx tsc --noEmit` from `apps/web` directly.
* **`npm run generate:contracts:check` cannot pass while this work is uncommitted.** It is purely a
  git-cleanliness gate (`git diff` + `git status` over generated dirs), so it reports "drift" that
  is really just new untracked files. Verify equivalently by running `npm run generate:contracts`
  twice and confirming the output is byte-identical. Run the real check after committing.

## What to review, per feature

Ordered by how much damage a defect would do.

### 1. #54 assistant-published flashcards — HIGHEST RISK, review first

New tables `published_flashcard_sets` / `published_flashcards`, deliberately **disjoint** from the
existing student-owned `flashcard_sets`. Routes: `publishedFlashcardSetList|Create|Cards|Publish|Delete`
(assistant) and `studentPublishedFlashcardSetList|Cards` (student).

**The security property to attack:** question banks store **correct answers** and are
assistant-gated to stop pre-exam exfiltration (`QuestionBankService.assertOwnsBank`, and the comment
above it). This feature is the only path by which bank content reaches students, so:

* Can a **student** reach any bank content other than cards an assistant explicitly published *and
  released*? Try: a draft (unreleased) set, another subject's set, a retracted set, a set from a
  subject they are not enrolled in. Draft and non-existent must be **indistinguishable**.
* Can an **assistant** read another assistant's bank through the publish endpoint? The
  `bank_id` predicate lives in SQL (`QuestionRepository.findQuestionsByIdsInBank`) **because
  `QuestionDetailDto` carries no `bank_id` and this cannot be checked in application code.** Pass
  question ids from a bank you do not own and confirm they are dropped, not returned — and that the
  response does not reveal whether those ids exist.
* Can an assistant read or mutate a **student's private** flashcard set, or vice versa? The
  disjoint-table design is meant to make this unrepresentable; confirm there is no code path that
  crosses.
* Card text is **snapshotted**, not FK'd to `questions`. Confirm editing or deleting the source bank
  question does not change or remove what students already study.

### 2. #52 quiz availability windows by team

Table `quiz_team_windows`, keyed on `project_teams` (live in prod) and **not** `student_groups`
(one of the 13 deferred timetable tables, absent from prod). Routes:
`knowledgeQuizAvailabilityList|Set|Clear|MyAvailability`.

* **Server-side enforcement is the point.** A student must not be able to start an attempt outside
  their effective window by calling `POST /start` directly, bypassing the UI. Test at: exactly
  `opensAt`, exactly `closesAt`, ±1ms either side.
* **Confirm it fails closed.** A previous revision of this returned `Ok` when the override lookup
  errored, which handed out access on a DB blip. The fix re-checks the global bounds in a
  `globalOnly()` fallback (`QuizAttemptStartService.ts`, ~lines 58–87). Verify the fallback cannot
  grant access the global window would deny.
* **Replacement, not union.** An override *replaces* both bounds for that team. A student whose team
  window has closed must be **refused during the global window** — if they get in, the semantics
  have regressed to a union. A `null` bound means open-ended, **not** "inherit the quiz value".
* Timestamps accept timezone offsets (`+01:00`), matching `localDatetimeToIso` and the existing
  `isoDateTime` convention. Check a save from a non-UTC browser does not 400.

### 3. #71 digest emails — **backend only, UI intentionally absent**

`digestCadence` on `assistants` + `students`; cron route `POST /reports/digest/run`; workflows
`digest-daily.yml` / `digest-weekly.yml`; mail routes `sendStaffDigestBatchRoute` /
`sendStudentDigestBatchRoute` in `tapiz-services/mail`.

* **The cadence selector UI does not exist.** This is a deliberate handoff, not an oversight — its
  home is the settings area the user is rewriting. Everything behind it is done and typed:
  `authService.get/updateStudentEmailPreferences`, the assistant equivalents, and
  `DIGEST_CADENCES` from `@tapizlabs/sdk/auth`. **No i18n keys were added.** Do not build this
  without coordinating with the user.
* **Mail batching is a correctness constraint, not an optimisation.** `tapiz-services/mail`
  rate-limits 10 requests / 15 min per IP and every LMS call shares one egress IP, so a
  per-recipient send would starve 2FA and password-reset mail. Confirm ONE request per ≤100
  recipients. **Do not add or change rate limiting** — explicit project prohibition.
* Everything must be `await`-ed before the response: Vercel freezes the function once the response
  is sent, so unawaited mail is not guaranteed to send.
* Confirm empty digests are suppressed at every level (assistant with no sessions, student with no
  deadlines *and* no grades, and both mail routes rejecting an empty payload).
* Confirm a mail-service failure does not abort the whole run.
* **Known imprecision, accepted:** `score_cells` has no timestamp, so grade freshness is gated on
  `score_sheets.updatedAt`. This over-reports (a touched sheet re-surfaces already-seen scores) but
  never under-reports, and cannot leak an unpublished score — the `studentVisible`/`releaseAt` gate
  applies independently. Verify that last claim rather than assuming it.

### 4. #2 per-subject QR rotation interval

`subjects.qrRotateIntervalSec`, nullable, bounds 10–300s.

* **`NULL` must mean "inherit the global 30s"** — that is what makes the deploy
  behaviour-preserving, since 30s is exactly what the web client previously hardcoded. Confirm no
  existing subject changes cadence. Do not let anyone "tidy" this into `DEFAULT 30`; that erases the
  difference between "never configured" and "deliberately 30".
* Bounds enforced in Zod **and** re-clamped in `SubjectBaseService`. Try out-of-range and
  non-integer values via the API directly.
* Only an assistant who owns the subject may retune it. Forge a foreign `subjectId`.
* The interval rides on the QR payload rather than a separate fetch, so confirm no extra query
  landed on the scan/QR hot path (serverless connection budget).
* Note: the interval is **frozen** from the initial payload client-side, so retuning mid-session
  does not retime a QR already on screen. Intended.

### 5. #14 attendance heatmap

Route `attendanceHeatmap`. Read-only, no migration.

* **Timezone:** bucketed `AT TIME ZONE 'Europe/Belgrade'` **in SQL**. There is a test pinning a
  timestamp that falls on a different weekday in UTC than in Belgrade, plus a DST case — verify it
  actually asserts what it claims.
* `sessions."createdAt"` is used as the "when class happened" signal because there is no held-at
  column. Sanity-check that this is true of how sessions are actually opened in practice.
* Cells are attendance **rate**, not raw scan counts, with `sessionCount` shipped alongside.
  Buckets with fewer than 2 sessions are suppressed rather than rendered as 0%.
* **Retention limit:** raw `attendances` rows do not outlive the current + previous academic year,
  so the heatmap cannot cover all time. Confirm the UI copy says so rather than implying otherwise.
* One aggregate query, no per-slot fan-out. Confirm.
* Assistant sees only their own subjects — forge a foreign `subjectId`.

## Known open items (not defects to re-find)

1. **`audit:font-scale` fails on `apps/web/src/features/settings/components/GuideSection.tsx:46`**
   (`text-[9px]`). This is in the **user's** uncommitted settings work, not Wave 2, and it is in an
   off-limits path. The fix is `text-3xs`. This audit is now blocking in CI, so it must be fixed
   before the branch can go green — but by the user, not by QA.
2. **`weekly-digest.yml` is superseded but not deleted.** Its schedule is disabled (it kept
   `workflow_dispatch`) because it and `digest-weekly.yml` both fired at `0 7 * * 1` over the same
   recipients — a guaranteed double send. Delete it once `digest-weekly.yml` has run cleanly in
   prod. The old `/reports/weekly-digest/run` route is marked deprecated but still mounted.
3. **`CalendarClock` is not exported from `@tapizlabs/ui`**, so #52's UI uses `CalendarCheck`. Per
   project rules the correct fix is adding a lucide re-export to `tapiz-design-system` and
   publishing — a separate repo and a version bump, deliberately not done for one icon.
4. **No Android surface for any Wave 2 feature.** All new contracts are
   `clientTargets: ["typescript"]`. #52's window is still enforced server-side on `POST /start`, so
   the Android app is correctly gated without knowing the feature exists.
5. **Contract-test coverage is still 182 routes short** (`apps/api/tests/contractCoverageBaseline.ts`,
   which may shrink but never grow). Wave 2 added tests for all its own routes and removed 2 entries.
   `timetable` (30), `resourceBooking` (26), `exam` (13), `mailbox` (13) still have **zero**.

## Suggested order of work for the QA session

1. Run the full check list above and confirm the numbers in "State of the tree" still hold.
2. Attack #54's two leak directions (student→bank, assistant→other assistant's bank). Highest
   blast radius; it is the only feature that moves answer keys toward students.
3. Attack #52's `POST /start` enforcement, especially the fail-closed fallback.
4. Verify #71's batching and the `studentVisible`/`releaseAt` gate on grade freshness.
5. Spot-check #2's `NULL`-means-inherit and #14's timezone test.
6. Report findings; do not fix the user's settings files or commit anything without asking.
