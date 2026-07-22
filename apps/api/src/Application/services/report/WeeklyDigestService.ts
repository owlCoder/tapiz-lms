import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";

const DIGEST_PERIOD_DAYS = 7;

/**
 * Weekly digest cron: reuses `ReportBaseService.buildReport` (same data already shown in the
 * assistant's on-demand PDF report) instead of a separate aggregation path, then emails a
 * summary to every assistant who opted in via `weeklyDigestEmailEnabled`.
 */
export class WeeklyDigestService {
  constructor(
    private readonly assistantRepo: IAssistantRepository,
    private readonly reportService: IReportBaseService,
    private readonly emailService: IEmailService,
    private readonly logger: ILogger,
  ) {}

  async sendDigests(): Promise<Result<number>> {
    try {
      // Filtered at the query level (isActive + weeklyDigestEmailEnabled) instead of
      // findAll() + one getEmailPreferences() round-trip per assistant — the expensive
      // buildReport() below now only runs for actual recipients, not every assistant.
      const assistantsResult = await this.assistantRepo.findWeeklyDigestRecipients();
      if (!assistantsResult.ok) return assistantsResult;

      let sent = 0;
      for (const assistant of assistantsResult.value) {
        try {
          const reportResult = await this.reportService.buildReport(assistant.id, DIGEST_PERIOD_DAYS);
          if (!reportResult.ok || reportResult.value.length === 0) continue;

          const subjects = reportResult.value.filter((r) => r.totalSessions > 0);
          if (subjects.length === 0) continue;

          await this.emailService.sendWeeklyDigest(assistant.email, {
            subjects: subjects.map((s) => ({
              subjectName: s.subjectName,
              totalSessions: s.totalSessions,
              avgAttendancePct: s.avgAttendancePct,
              studentsAtRiskCount: s.studentsAtRisk.length,
            })),
          });
          sent++;
        } catch (e) {
          this.logger.warn("[WeeklyDigestService.sendDigests] failed for one assistant", { assistantId: assistant.id, error: e });
        }
      }
      return Ok(sent);
    } catch (e) {
      this.logger.error("[WeeklyDigestService.sendDigests] failed", { error: e });
      return Err("Greška pri slanju nedeljnih izveštaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
