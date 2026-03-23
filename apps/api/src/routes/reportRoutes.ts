import { Response, Router, NextFunction } from "express";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { SubjectAssistantRepository } from "../Database/repositories/SubjectAssistantRepository";
import { AppDataSource } from "../config/database";

const router = Router();
const subjectAssistantRepo = new SubjectAssistantRepository();

interface ReportData {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  absenceThreshold: number;
  totalSessions: number;
  enrolledCount: number;
  avgAttendancePct: number;
  studentsAtRisk: {
    studentId: number;
    firstName: string;
    lastName: string;
    indexNumber: number;
    smer: string;
    enrollmentYear: number;
    attended: number;
    totalSessions: number;
    attendancePct: number;
    remainingAllowed: number;
  }[];
  sessionAttendance: {
    sessionNumber: number;
    count: number;
    pct: number;
    createdAt: string;
  }[];
  lowestSessions: { sessionNumber: number; count: number; pct: number }[];
  periodStart: string;
  periodEnd: string;
}

async function buildReport(assistantId: number, periodDays: number): Promise<ReportData[]> {
  const subjectsResult = await subjectAssistantRepo.findSubjectsByAssistant(assistantId);
  if (!subjectsResult.ok) throw new Error(subjectsResult.error);
  const subjects = subjectsResult.value;

  const now = new Date();
  const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

  const reports: ReportData[] = await Promise.all(
    subjects.map(async (subject) => {
      const rows: any[] = await AppDataSource.query(
        `SELECT
           se.id            AS "sessionId",
           se."sessionNumber",
           se."createdAt"   AS "sessionCreatedAt",
           COUNT(a.id)      AS "attendanceCount"
         FROM sessions se
         LEFT JOIN attendances a ON a.session_id = se.id
         WHERE se.subject_id = $1
         GROUP BY se.id, se."sessionNumber", se."createdAt"
         ORDER BY se."sessionNumber" ASC`,
        [subject.id],
      );

      const enrolledRows: any[] = await AppDataSource.query(
        `SELECT
           st.id                AS "studentId",
           st."firstName",
           st."lastName",
           st."indexNumber",
           st."smer",
           st."enrollmentYear",
           COUNT(a.id)          AS "attended"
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
      const attendanceRequired = 100 - subject.absenceThreshold;
      const maxAbsences = Math.floor(totalSessions * subject.absenceThreshold / 100);

      const studentsAtRisk = enrolledRows
        .map((s) => {
          const attended = parseInt(s.attended);
          const absences = totalSessions - attended;
          const remainingAllowed = maxAbsences - absences;
          const attendancePct = totalSessions > 0 ? Math.round(attended / totalSessions * 100) : 0;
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
        pct: enrolledCount > 0 ? Math.round(parseInt(r.attendanceCount) / enrolledCount * 100) : 0,
        createdAt: r.sessionCreatedAt,
      }));

      const avgAttendancePct = enrolledCount > 0 && totalSessions > 0
        ? Math.round(
            enrolledRows.reduce((sum, s) => sum + parseInt(s.attended), 0) /
            (enrolledCount * totalSessions) * 100,
          )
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
        totalSessions,
        enrolledCount,
        avgAttendancePct,
        studentsAtRisk,
        sessionAttendance,
        lowestSessions,
        periodStart: periodStart.toISOString(),
        periodEnd: now.toISOString(),
      };
    }),
  );

  return reports;
}

// GET /api/reports/weekly
router.get("/weekly", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const reports = await buildReport(req.user!.sub, 7);
      res.json({ period: "weekly", reports });
    } catch (e) { next(e); }
  },
);

// GET /api/reports/monthly
router.get("/monthly", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const reports = await buildReport(req.user!.sub, 30);
      res.json({ period: "monthly", reports });
    } catch (e) { next(e); }
  },
);

export default router;
