import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { Ok, Err, Result } from "../../../shared/result";
import { ReportData } from "../../../Domain/dto/reports/ReportDataDto";
import { IReportQueryRepository } from "../../../Domain/repositories/report/IReportQueryRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import type { ILogger } from "../../../Domain/ports/ILogger";

const CACHE_TTL_SECONDS = 5 * 60; // 5 minutes

export class ReportBaseService implements IReportBaseService {

  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly reportQueryService: IReportQueryRepository,
    private readonly logger: ILogger,
  ) { }

  private cacheKey(assistantId: number, periodDays: number): string {
    return `report:${assistantId}:${periodDays}`;
  }

  async buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>> {
    const key = this.cacheKey(assistantId, periodDays);

    try {
      const reports = await getOrSet<ReportData[]>(key, CACHE_TTL_SECONDS, () =>
        this.fetchReport(assistantId, periodDays),
      );
      return Ok(reports);
    } catch (e) {
      this.logger.error("[ReportBaseService.buildReport] failed", { assistantId, periodDays, error: e });
      return Err("Greška pri generisanju izveštaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  private async fetchReport(assistantId: number, periodDays: number): Promise<ReportData[]> {
    const subjectsResult = await this.subjectAssistantRepo.findSubjectsByAssistant(assistantId);
    if (!subjectsResult.ok) {
      throw new Error(subjectsResult.error);
    }

    const now = new Date();
    const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

    const subjectIds = subjectsResult.value.map(s => s.id);
    const [sessionBatch, enrolledBatch] = await Promise.all([
      this.reportQueryService.getSessionRowsBatch(subjectIds),
      this.reportQueryService.getEnrolledRowsBatch(subjectIds),
    ]);

    return subjectsResult.value.map((subject) => {
        const rows = sessionBatch.get(subject.id) ?? [];
        const enrolledRows = enrolledBatch.get(subject.id) ?? [];

        const totalSessions = rows.length;
        const enrolledCount = enrolledRows.length;
        const maxAbsences = subject.absenceThreshold;

        const studentsAtRisk = enrolledRows
          .map((s) => {
            const attended = s.attended as unknown as number;
            const absences = totalSessions - attended;
            const remainingAllowed = maxAbsences - absences;
            const attendancePct =
              totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
            return {
              studentId: s.studentId as unknown as number,
              firstName: s.firstName,
              lastName: s.lastName,
              indexNumber: s.indexNumber as unknown as number,
              smer: s.smer,
              enrollmentYear: s.enrollmentYear as unknown as number,
              attended,
              totalSessions,
              attendancePct,
              remainingAllowed,
            };
          })
          .filter((s) => s.remainingAllowed <= 2);

        const sessionAttendance = rows.map((r) => ({
          sessionNumber: r.sessionNumber,
          sessionType: r.sessionType,
          count: r.attendanceCount as unknown as number,
          pct:
            enrolledCount > 0
              ? Math.round(((r.attendanceCount as unknown as number) / enrolledCount) * 100)
              : 0,
          createdAt: r.sessionCreatedAt,
        }));

        const totalAttended = enrolledRows.reduce(
          (sum, s) => sum + (s.attended as unknown as number),
          0,
        );
        const avgAttendancePct =
          enrolledCount > 0 && totalSessions > 0
            ? Math.round((totalAttended / (enrolledCount * totalSessions)) * 100)
            : 0;

        const lowestSessions = [...sessionAttendance]
          .sort((a, b) => a.pct - b.pct)
          .slice(0, 3)
          .map(({ sessionNumber, count, pct }) => ({ sessionNumber, count, pct }));

        return {
          subjectId: subject.id,
          subjectName: subject.name,
          subjectCode: subject.code,
          absenceThreshold: subject.absenceThreshold,
          academicYear: subject.academicYear,
          totalSessions,
          enrolledCount,
          avgAttendancePct,
          studentsAtRisk,
          sessionAttendance,
          lowestSessions,
          periodStart: periodStart.toISOString(),
          periodEnd: now.toISOString(),
        } satisfies ReportData;
      });
  }
}