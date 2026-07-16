/** Row counts of purge candidates, used by dry runs and reporting. */
export interface RetentionCandidateCounts {
  attendances: number;
  notifications: number;
  activityLogs: number;
  auditLogs: number;
  expiredDrafts: number;
}

/**
 * Persistence side of the retention job. All methods are idempotent; delete
 * methods work in bounded batches (LIMIT subselects) so a single call never
 * exceeds the statement timeout — the service loops them under a time budget.
 */
export interface IRetentionRepository {
  /** Academic years strictly older than `olderThan` (format YYYY/YYYY) that still have subjects. */
  listPurgeableAcademicYears(olderThan: string): Promise<string[]>;
  countPurgeCandidates(years: string[], cutoffs: { notifications: Date; activityLogs: Date; auditLogs: Date }): Promise<RetentionCandidateCounts>;
  /** Upsert per-(student, subject) rollups for the given academic years. Returns upserted row count. */
  upsertAttendanceSummaries(years: string[]): Promise<number>;
  deleteAttendancesBatch(years: string[], limit: number): Promise<number>;
  deleteNotificationsBatch(cutoff: Date, limit: number): Promise<number>;
  deleteActivityLogsBatch(cutoff: Date, limit: number): Promise<number>;
  deleteAuditLogsBatch(cutoff: Date, limit: number): Promise<number>;
  deleteExpiredDraftsBatch(limit: number): Promise<number>;
}
