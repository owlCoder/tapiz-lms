import type { ILogger } from "../../../Domain/ports/ILogger";
import type { IRetentionRepository } from "../../../Domain/repositories/maintenance/IRetentionRepository";
import type { IRetentionService, RetentionRunReport } from "../../../Domain/services/maintenance/IRetentionService";

/**
 * Data-retention policy (documented in apps/api/RETENTION.md — keep both in sync):
 * - attendances: rolled up into attendance_summaries per (student, subject), then raw
 *   rows purged for academic years OLDER than current + previous (≈15-month grace).
 * - notifications: purged after 12 months by default (reads cascade).
 * - activity_logs: purged after 12 months by default.
 * - audit_logs: purged after 12 months by default (aligned with the other operational logs).
 * - storage_audit_log: purged after 12 months (no per-university override). Files and their
 *   records are never purged here.
 * - content_drafts: purged past their own expires_at (7-day TTL set on write).
 * - office_hours_slots: purged 12 months after the slot's start time by default (bookings cascade).
 * - completed practice quiz attempts: only the latest 10 per (student, quiz) are retained;
 *   older completed practice rows are purged and attempt_answers cascade with the parent.
 *   Active/unsubmitted attempts are retained and academic/non-practice attempts are untouched.
 * - quiz_attempts: in-progress JSON (draftAnswers/questionOrder/optionOrders) is cleared
 *   after the per-university cutoff — score/maxScore and attempt_answers.selectedOptions are
 *   never touched by this stripping step. Academic/non-practice attempts are never deleted.
 * - Grades/scoresheets and academic knowledge results (scores + selected answers), forms,
 *   documents, materials: NEVER purged. Practice attempts beyond the cap are the explicit
 *   exception and are deleted together with their answer rows.
 *
 * The 5 month-counts above are global defaults. A university can override any of them
 * (`universities.notification_retention_months` etc., see institution.schema.ts) — the
 * repository resolves the per-row cutoff via SQL COALESCE(override, default), so a row
 * with no resolvable owning university (or a university with no override) always falls
 * back to these constants.
 */
const NOTIFICATION_RETENTION_MONTHS = 12;
const ACTIVITY_LOG_RETENTION_MONTHS = 12;
const AUDIT_LOG_RETENTION_MONTHS = 12;
const OFFICE_HOURS_RETENTION_MONTHS = 12;
const PRACTICE_QUIZ_ATTEMPTS_KEEP_COUNT = 10;
const QUIZ_ATTEMPT_PAYLOAD_RETENTION_MONTHS = 12;
/**
 * Shorter than the 12 months used elsewhere (#159). These rows exist to answer "is this sign-in
 * familiar", and the familiarity window is 90 days — anything older is already ignored by the
 * comparison, so keeping it would retain network and device data for no purpose.
 */
const LOGIN_EVENT_RETENTION_MONTHS = 6;

const BATCH_SIZE = 5000;
// Stay well under Vercel's 60s maxDuration; an unfinished run reports done=false
// and the external cron's next invocation continues where this one stopped.
const TIME_BUDGET_MS = 40_000;

/** Academic year label ("2025/2026") active on the given date; years start on Oct 1. */
function academicYearLabel(date: Date): string {
  const start = date.getMonth() + 1 >= 10 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}/${start + 1}`;
}

function previousAcademicYearLabel(current: string): string {
  const start = parseInt(current.slice(0, 4), 10) - 1;
  return `${start}/${start + 1}`;
}

export class RetentionService implements IRetentionService {
  constructor(
    private readonly repo: IRetentionRepository,
    private readonly logger: ILogger,
  ) {}

  async run(opts?: { dryRun?: boolean }): Promise<RetentionRunReport> {
    const dryRun = opts?.dryRun ?? false;
    const now = new Date();
    const currentYear = academicYearLabel(now);
    const previousYear = previousAcademicYearLabel(currentYear);
    const defaults = {
      notifications: NOTIFICATION_RETENTION_MONTHS,
      activityLogs: ACTIVITY_LOG_RETENTION_MONTHS,
      auditLogs: AUDIT_LOG_RETENTION_MONTHS,
      officeHours: OFFICE_HOURS_RETENTION_MONTHS,
      practiceQuizAttemptsKeepCount: PRACTICE_QUIZ_ATTEMPTS_KEEP_COUNT,
      quizAttemptPayloads: QUIZ_ATTEMPT_PAYLOAD_RETENTION_MONTHS,
      loginEvents: LOGIN_EVENT_RETENTION_MONTHS,
    };

    // Everything strictly older than the previous academic year is purgeable;
    // the current and previous years always keep raw attendance rows.
    const purgeableYears = await this.repo.listPurgeableAcademicYears(previousYear);

    const report: RetentionRunReport = {
      dryRun,
      purgeableAcademicYears: purgeableYears,
      keptAcademicYears: [currentYear, previousYear],
      attendanceSummariesUpserted: 0,
      attendancesDeleted: 0,
      notificationsDeleted: 0,
      activityLogsDeleted: 0,
      auditLogsDeleted: 0,
      storageAuditLogsDeleted: 0,
      draftsDeleted: 0,
      officeHoursSlotsDeleted: 0,
      practiceQuizAttemptsDeleted: 0,
      quizAttemptPayloadsStripped: 0,
      loginEventsDeleted: 0,
      refreshTokensDeleted: 0,
      done: true,
    };

    if (dryRun) {
      const counts = await this.repo.countPurgeCandidates(purgeableYears, defaults);
      report.attendancesDeleted = counts.attendances;
      report.notificationsDeleted = counts.notifications;
      report.activityLogsDeleted = counts.activityLogs;
      report.auditLogsDeleted = counts.auditLogs;
      report.storageAuditLogsDeleted = counts.storageAuditLogs;
      report.draftsDeleted = counts.expiredDrafts;
      report.officeHoursSlotsDeleted = counts.expiredOfficeHoursSlots;
      report.practiceQuizAttemptsDeleted = counts.practiceQuizAttemptsToDelete;
      report.quizAttemptPayloadsStripped = counts.quizAttemptPayloadsToStrip;
      report.loginEventsDeleted = counts.loginEvents;
      report.refreshTokensDeleted = counts.refreshTokens;
      return report;
    }

    // Aggregate BEFORE deleting — the upsert is idempotent, so a run that dies
    // between the two steps just re-aggregates on the next invocation.
    report.attendanceSummariesUpserted = await this.repo.upsertAttendanceSummaries(purgeableYears);

    const deadline = Date.now() + TIME_BUDGET_MS;
    const drain = async (step: () => Promise<number>, add: (n: number) => void): Promise<boolean> => {
      for (;;) {
        if (Date.now() >= deadline) return false;
        const deleted = await step();
        add(deleted);
        if (deleted < BATCH_SIZE) return true;
      }
    };

    const drained =
      (await drain(() => this.repo.deleteAttendancesBatch(purgeableYears, BATCH_SIZE), (n) => { report.attendancesDeleted += n; }))
      && (await drain(() => this.repo.deleteNotificationsBatch(defaults.notifications, BATCH_SIZE), (n) => { report.notificationsDeleted += n; }))
      && (await drain(() => this.repo.deleteActivityLogsBatch(defaults.activityLogs, BATCH_SIZE), (n) => { report.activityLogsDeleted += n; }))
      && (await drain(() => this.repo.deleteAuditLogsBatch(defaults.auditLogs, BATCH_SIZE), (n) => { report.auditLogsDeleted += n; }))
      && (await drain(() => this.repo.deleteStorageAuditLogsBatch(defaults.auditLogs, BATCH_SIZE), (n) => { report.storageAuditLogsDeleted += n; }))
      && (await drain(() => this.repo.deleteExpiredDraftsBatch(BATCH_SIZE), (n) => { report.draftsDeleted += n; }))
      && (await drain(() => this.repo.deleteExpiredOfficeHoursSlotsBatch(defaults.officeHours, BATCH_SIZE), (n) => { report.officeHoursSlotsDeleted += n; }))
      && (await drain(() => this.repo.deletePracticeQuizAttemptsBatch(defaults.practiceQuizAttemptsKeepCount, BATCH_SIZE), (n) => { report.practiceQuizAttemptsDeleted += n; }))
      && (await drain(() => this.repo.stripQuizAttemptPayloadsBatch(defaults.quizAttemptPayloads, BATCH_SIZE), (n) => { report.quizAttemptPayloadsStripped += n; }))
      && (await drain(() => this.repo.deleteLoginEventsBatch(defaults.loginEvents, BATCH_SIZE), (n) => { report.loginEventsDeleted += n; }))
      && (await drain(() => this.repo.deleteExpiredRefreshTokensBatch(BATCH_SIZE), (n) => { report.refreshTokensDeleted += n; }));

    report.done = drained;
    this.logger.info("Retention run finished", report);
    return report;
  }
}
