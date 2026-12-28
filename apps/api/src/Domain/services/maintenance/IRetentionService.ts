export interface RetentionRunReport {
  dryRun: boolean;
  /** Academic years whose raw attendance rows are eligible for purge this run. */
  purgeableAcademicYears: string[];
  /** Academic years kept raw (current + previous). */
  keptAcademicYears: string[];
  attendanceSummariesUpserted: number;
  attendancesDeleted: number;
  notificationsDeleted: number;
  activityLogsDeleted: number;
  auditLogsDeleted: number;
  storageAuditLogsDeleted: number;
  loginEventsDeleted: number;
  refreshTokensDeleted: number;
  draftsDeleted: number;
  officeHoursSlotsDeleted: number;
  /** Completed practice attempts removed; their attempt_answers cascade with the parent row. */
  practiceQuizAttemptsDeleted: number;
  quizAttemptPayloadsStripped: number;
  /** False when the time budget ran out before all batches drained — cron simply calls again. */
  done: boolean;
}

export interface IRetentionService {
  run(opts?: { dryRun?: boolean }): Promise<RetentionRunReport>;
}
