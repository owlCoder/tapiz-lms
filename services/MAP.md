# Services — Map

> Navigation map for `services/`. Read this before exploring. See [`CLAUDE.md`](CLAUDE.md) for rules.

## Structure

- **excel/ routes** (3): `examRegistrationsRoute`, `formsRoute`, `scoresheetRoute`
- **mail/ routes** (13): `readyRoute`, `send2faRoute`, `sendAlertRoute`, `sendNewSignInRoute`, `sendResetPasswordRoute`, `sendResourceBookingNoticeRoute`, `sendSessionSummaryRoute`, `sendStaffDigestBatchRoute`, `sendStorageQuotaAlertRoute`, `sendStudentCredentialsBatchRoute`, `sendStudentDigestBatchRoute`, `sendTimetableChangeNoticeRoute`, `sendWeeklyDigestRoute`
- **pdf/ routes** (13): `academicCalendarRoute`, `attendancesRoute`, `formsRoute`, `questionBankRoute`, `quizScoresRoute`, `roomOccupancyRoute`, `rosterRoute`, `scoresheetRoute`, `sessionsRoute`, `statsRoute`, `teamsRoute`, `timetableRoute`, `transcriptRoute`
- **`../packages/service-kit`** (`@stative/service-kit`): brand, print palette, error handler, LMS sign-in check
