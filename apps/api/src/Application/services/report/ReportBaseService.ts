import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { Ok, Err, Result } from "../../../core/Result";
import { ReportData } from "../../../Domain/dto/reports/ReportDataDto";
import { CacheEntry } from "../../../Domain/dto/reports/ReportInternalDto";
import { IReportQueryRepository } from "../../../Domain/repositories/report/IReportQueryRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";


const CACHE_TTL_MS = 5 * 60 * 1000;

export class ReportBaseService implements IReportBaseService {
  private readonly cache = new Map<string, CacheEntry<ReportData[]>>();

  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly reportQueryService: IReportQueryRepository,
  ) {}

  private cacheKey(assistantId: number, periodDays: number): string {
    return `${assistantId}:${periodDays}`;
  }

  private getCached(key: string): ReportData[] | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.data;
  }

  private setCached(key: string, data: ReportData[]): void {
    this.cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  async buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>> {
    const key = this.cacheKey(assistantId, periodDays);
    const cached = this.getCached(key);
    if (cached) return Ok(cached);

    const subjectsResult = await this.subjectAssistantRepo.findSubjectsByAssistant(assistantId);
    if (!subjectsResult.ok) return Err(subjectsResult.error, StatusByCode[ErrorCode.INTERNAL]);

    const now = new Date();
    const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

    try {
      // Fetch all subjects in parallel instead of sequentially
      const reports = await Promise.all(
        subjectsResult.value.map(async (subject) => {
          const [rows, enrolledRows] = await Promise.all([
            this.reportQueryService.getSessionRows(subject.id),
            this.reportQueryService.getEnrolledRows(subject.id),
          ]);

          const totalSessions  = rows.length;
          const enrolledCount  = enrolledRows.length;
          const maxAbsences    = subject.absenceThreshold;

          // No parseInt needed — SQL casts to int via ::int
          const studentsAtRisk = enrolledRows
            .map((s) => {
              const attended         = s.attended as unknown as number;
              const absences         = totalSessions - attended;
              const remainingAllowed = maxAbsences - absences;
              const attendancePct    =
                totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
              return {
                studentId:       s.studentId as unknown as number,
                firstName:       s.firstName,
                lastName:        s.lastName,
                indexNumber:     s.indexNumber as unknown as number,
                smer:            s.smer,
                enrollmentYear:  s.enrollmentYear as unknown as number,
                attended,
                totalSessions,
                attendancePct,
                remainingAllowed,
              };
            })
            .filter((s) => s.remainingAllowed <= 2);

          const sessionAttendance = rows.map((r) => ({
            sessionNumber: r.sessionNumber,
            count:         r.attendanceCount as unknown as number,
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
            subjectId:        subject.id,
            subjectName:      subject.name,
            subjectCode:      subject.code,
            absenceThreshold: subject.absenceThreshold,
            totalSessions,
            enrolledCount,
            avgAttendancePct,
            studentsAtRisk,
            sessionAttendance,
            lowestSessions,
            periodStart:      periodStart.toISOString(),
            periodEnd:        now.toISOString(),
          } satisfies ReportData;
        }),
      );

      this.setCached(key, reports);
      return Ok(reports);
    } catch {
      return Err("Greška pri generisanju izveštaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
