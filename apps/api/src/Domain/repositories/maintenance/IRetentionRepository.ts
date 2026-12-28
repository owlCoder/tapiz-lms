/** Row counts of purge candidates, used by dry runs and reporting. */
export interface RetentionCandidateCounts {
  attendances: number;
  notifications: number;
  activityLogs: number;
  auditLogs: number;
  storageAuditLogs: number;
  expiredDrafts: number;
  expiredOfficeHoursSlots: number;
  practiceQuizAttemptsToDelete: number;
  quizAttemptPayloadsToStrip: number;
  loginEvents: number;
  refreshTokens: number;
}

/**
 * Persistence side of the retention job. All methods are idempotent; delete
 * methods work in bounded batches (LIMIT subselects) so a single call never
 * exceeds the statement timeout — the service loops them under a time budget.
 */
/**
 * Global fallback policy values, used via SQL COALESCE wherever a row's owning
 * university has no override set (including rows with no resolvable owning university —
 * e.g. super_admin-attributed audit_logs — which always fall back to these defaults).
 */
export interface RetentionPolicyDefaults {
  notifications: number;
  activityLogs: number;
  auditLogs: number;
  officeHours: number;
  /** Fixed global count of completed practice attempts kept per (student, quiz); not overridable. */
  practiceQuizAttemptsKeepCount: number;
  quizAttemptPayloads: number;
  loginEvents: number;
  // No `refreshTokens` entry on purpose: refresh tokens are pruned by their own `expires_at`,
  // not by an age policy. An unexpired token is a live credential regardless of its age, and a
  // months-based override could delete one that is still in use.
}

export interface IRetentionRepository {
  /** Academic years strictly older than `olderThan` (format YYYY/YYYY) that still have subjects. */
  listPurgeableAcademicYears(olderThan: string): Promise<string[]>;
  countPurgeCandidates(years: string[], defaults: RetentionPolicyDefaults): Promise<RetentionCandidateCounts>;
  /** Upsert per-(student, subject) rollups for the given academic years. Returns upserted row count. */
  upsertAttendanceSummaries(years: string[]): Promise<number>;
  deleteAttendancesBatch(years: string[], limit: number): Promise<number>;
  /** Cutoff per row = its owning university's override, or `defaultMonths` if unset/unresolvable. */
  deleteNotificationsBatch(defaultMonths: number, limit: number): Promise<number>;
  deleteActivityLogsBatch(defaultMonths: number, limit: number): Promise<number>;
  deleteAuditLogsBatch(defaultMonths: number, limit: number): Promise<number>;
  /** File upload/delete records. They carry no faculty, so a single global window applies. */
  deleteStorageAuditLogsBatch(defaultMonths: number, limit: number): Promise<number>;
  deleteExpiredDraftsBatch(limit: number): Promise<number>;
  /** Deletes office_hours_slots whose startsAt is before the per-university cutoff; bookings cascade. */
  deleteExpiredOfficeHoursSlotsBatch(defaultMonths: number, limit: number): Promise<number>;
  /**
   * Deletes completed practice attempts older than the latest fixed number kept per (student, quiz).
   * The attempt_answers rows are removed by the existing attempt_id ON DELETE CASCADE FK.
   * Never targets active/unsubmitted attempts or non-practice quizzes.
   */
  deletePracticeQuizAttemptsBatch(keepCount: number, limit: number): Promise<number>;
  /**
   * Strips heavy in-progress JSON (draftAnswers/questionOrder/optionOrders) from
   * submitted quiz_attempts older than the per-university cutoff. Never touches score/maxScore
   * or attempt_answers.selectedOptions (still read by the results review UI).
   */
  stripQuizAttemptPayloadsBatch(defaultMonths: number, limit: number): Promise<number>;
  /**
   * Deletes sign-in records older than the cutoff (#159). Unlike the other tables here this has no
   * per-university override: the rows carry no faculty and are not an institutional record, so a
   * single global window applies.
   */
  deleteLoginEventsBatch(defaultMonths: number, limit: number): Promise<number>;

  /** Expired refresh tokens. Pruned by `expires_at`, not by age, since an unexpired token is live. */
  deleteExpiredRefreshTokensBatch(limit: number): Promise<number>;
}
