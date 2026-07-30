import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

const DIGEST_PERIOD_DAYS = 7;

/**
 * Concurrent digests in flight. Matches `REPORT_BUILD_CONCURRENCY` in `DigestService`, which
 * replaced the same unbounded pattern: each iteration is a cold per-assistant report build issuing
 * ~3 queries against a pool of `max: 1`, so an unbounded fan-out here competes for the same
 * 20-connection tier that live traffic uses.
 *
 * This service is worse than its successor in one respect and it is worth naming: it has no paging,
 * so the fan-out was over EVERY recipient at once rather than over a 500-row page, and each slot
 * also holds an SMTP send. It survives only as the manual fallback behind
 * `/reports/weekly-digest/run` while `digest-weekly.yml` proves itself in production.
 */
const DIGEST_CONCURRENCY = 5;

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

      // Each assistant's digest is independent (own report build + own email), so one failure must
      // not cost the rest theirs — but independence is a reason to isolate failures, not a reason to
      // start every build at once. `mapWithConcurrency` has `Promise.all` semantics, so the outcome
      // is captured per assistant here to keep the settled behaviour the collection loop below
      // expects; without this wrapper a single rejection would abort the whole run.
      const results = await mapWithConcurrency<
        (typeof assistantsResult.value)[number],
        PromiseSettledResult<boolean>
      >(assistantsResult.value, DIGEST_CONCURRENCY, async (assistant) => {
        try {
          const reportResult = await this.reportService.buildReport(assistant.id, DIGEST_PERIOD_DAYS);
          if (!reportResult.ok || reportResult.value.length === 0) return { status: "fulfilled", value: false };

          const subjects = reportResult.value.filter((r) => r.totalSessions > 0);
          if (subjects.length === 0) return { status: "fulfilled", value: false };

          await this.emailService.sendWeeklyDigest(assistant.email, {
            subjects: subjects.map((s) => ({
              subjectName: s.subjectName,
              totalSessions: s.totalSessions,
              avgAttendancePct: s.avgAttendancePct,
              studentsAtRiskCount: s.studentsAtRisk.length,
            })),
          });
          return { status: "fulfilled", value: true };
        } catch (reason) {
          return { status: "rejected", reason };
        }
      });

      let sent = 0;
      results.forEach((result, i) => {
        if (result.status === "fulfilled") {
          if (result.value) sent++;
        } else {
          this.logger.warn("[WeeklyDigestService.sendDigests] failed for one assistant", {
            assistantId: assistantsResult.value[i].id,
            error: result.reason,
          });
        }
      });
      return Ok(sent);
    } catch (e) {
      this.logger.error("[WeeklyDigestService.sendDigests] failed", { error: e });
      return Err("Greška pri slanju nedeljnih izveštaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
