# Services — Map

> Navigation map for `services/`. Read this before exploring. See [`CLAUDE.md`](CLAUDE.md) for rules.

## Structure

- **excel/ routes** (3): `examRegistrationsRoute`, `formsRoute`, `scoresheetRoute`
- **mail/ routes** (13): `readyRoute`, `send2faRoute`, `sendAlertRoute`, `sendNewSignInRoute`, `sendResetPasswordRoute`, `sendResourceBookingNoticeRoute`, `sendSessionSummaryRoute`, `sendStaffDigestBatchRoute`, `sendStorageQuotaAlertRoute`, `sendStudentCredentialsBatchRoute`, `sendStudentDigestBatchRoute`, `sendTimetableChangeNoticeRoute`, `sendWeeklyDigestRoute`
- **pdf/ routes** (13): `academicCalendarRoute`, `attendancesRoute`, `formsRoute`, `questionBankRoute`, `quizScoresRoute`, `roomOccupancyRoute`, `rosterRoute`, `scoresheetRoute`, `sessionsRoute`, `statsRoute`, `teamsRoute`, `timetableRoute`, `transcriptRoute`
- **storage/ routes** (2): `opsRoute`, `publicRoute`
- **`../packages/service-kit`** (`@stative/service-kit`): brand, print palette, error handler, LMS sign-in check

## Where to look (manual — keep terse)

| Task | Start here |
|---|---|
| Storage v2 data plane (upload/download/delete/versions) | `storage/src/routes/v2/` (`filesRoute.ts`, `quotaUsageRoute.ts`, `uploadsRoute.ts`) — `x-api-secret` auth; not listed above (subfolder) |
| Storage v2 admin plane (quotas/file-types/audit/statistics/providers) | `storage/src/routes/admin/adminRoute.ts` — LMS-issued Bearer JWT (HS256, shared `STORAGE_LMS_JWT_SECRET` — no JWKS, see `storage/src/middleware/adminAuth.ts` doc comment for why) |
| Storage v2 internal plane (AV-scan callback, cron jobs-tick) | `storage/src/routes/internal/internalRoute.ts` — HMAC signature (scan callback) or `x-cron-secret` (jobs-tick, triggered by `.github/workflows/storage-retention-cron.yml` since Vercel has no persistent scheduler) |
| Storage v2 retention (no soft-delete, no default expiry; scoped admin lifecycle policies only) | `storage/src/services/jobsService.ts` (`tickJobs`), `storage/src/services/filesService.ts` (`hardDeleteFile` — files-then-objects delete order matters, FK dependency) |
