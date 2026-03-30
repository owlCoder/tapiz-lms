import type { IReportService } from "../Domain/services/IReportService";
import type { ISubjectAssistantRepository } from "../Domain/repositories/ISubjectAssistantRepository";
import { DataSource } from "typeorm";
import { Result, Err, Ok } from "../core/Result";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { ReportData } from "../Domain/dto/reports/ReportDataDto";

export class ReportService implements IReportService {
  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantRepository,
    private readonly dataSource: DataSource,
  ) {}

  async buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>> {
    const subjectsResult = await this.subjectAssistantRepo.findSubjectsByAssistant(assistantId);
    if (!subjectsResult.ok) return Err(subjectsResult.error, StatusByCode[ErrorCode.INTERNAL]);
    const subjects = subjectsResult.value;

    const now = new Date();
    const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

    try {
      // Sekvencijalni loop — pool max:1 zabranjuje paralelne konekcije
      const reports: ReportData[] = [];
      for (const subject of subjects) {
          const rows: any[] = await this.dataSource.query(
            `SELECT se.id AS "sessionId", se."sessionNumber", se."createdAt" AS "sessionCreatedAt",
                    COUNT(a.id) AS "attendanceCount"
             FROM sessions se
             LEFT JOIN attendances a ON a.session_id = se.id
             WHERE se.subject_id = $1
             GROUP BY se.id, se."sessionNumber", se."createdAt"
             ORDER BY se."sessionNumber" ASC`,
            [subject.id],
          );

          const enrolledRows: any[] = await this.dataSource.query(
            `SELECT st.id AS "studentId", st."firstName", st."lastName", st."indexNumber",
                    st."smer", st."enrollmentYear", COUNT(a.id) AS "attended"
             FROM student_subjects ss
             JOIN students st ON st.id = ss.student_id
             LEFT JOIN attendances a ON a.student_id = st.id
               AND a.session_id IN (SELECT id FROM sessions WHERE subject_id = $1)
             WHERE ss.subject_id = $1
             GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear"
             ORDER BY COUNT(a.id) ASC`,
            [subject.id],
          );

          const totalSessions = rows.length;
          const enrolledCount = enrolledRows.length;
          const maxAbsences = subject.absenceThreshold;

          const studentsAtRisk = enrolledRows
            .map((s) => {
              const attended = parseInt(s.attended);
              const absences = totalSessions - attended;
              const remainingAllowed = maxAbsences - absences;
              const attendancePct = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
              return {
                studentId: parseInt(s.studentId),
                firstName: s.firstName,
                lastName: s.lastName,
                indexNumber: parseInt(s.indexNumber),
                smer: s.smer,
                enrollmentYear: parseInt(s.enrollmentYear),
                attended,
                totalSessions,
                attendancePct,
                remainingAllowed,
              };
            })
            .filter((s) => s.remainingAllowed <= 2);

          const sessionAttendance = rows.map((r) => ({
            sessionNumber: r.sessionNumber,
            count: parseInt(r.attendanceCount),
            pct: enrolledCount > 0 ? Math.round((parseInt(r.attendanceCount) / enrolledCount) * 100) : 0,
            createdAt: r.sessionCreatedAt,
          }));

          const avgAttendancePct =
            enrolledCount > 0 && totalSessions > 0
              ? Math.round(
                  (enrolledRows.reduce((sum, s) => sum + parseInt(s.attended), 0) /
                    (enrolledCount * totalSessions)) *
                    100,
                )
              : 0;

          const lowestSessions = [...sessionAttendance]
            .sort((a, b) => a.pct - b.pct)
            .slice(0, 3)
            .map(({ sessionNumber, count, pct }) => ({ sessionNumber, count, pct }));

          reports.push({
            subjectId: subject.id,
            subjectName: subject.name,
            subjectCode: subject.code,
            absenceThreshold: subject.absenceThreshold,
            totalSessions,
            enrolledCount,
            avgAttendancePct,
            studentsAtRisk,
            sessionAttendance,
            lowestSessions,
            periodStart: periodStart.toISOString(),
            periodEnd: now.toISOString(),
          });
      }

      return Ok(reports);
    } catch {
      return Err("Greška pri generisanju izveštaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
