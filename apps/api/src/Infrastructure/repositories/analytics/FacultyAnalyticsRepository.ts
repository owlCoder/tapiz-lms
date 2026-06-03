import { eq, and, count, gte, lte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, quizzes, posts, sessions, assistants, students } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export interface SubjectActivityKpi {
  subjectId: number;
  subjectName: string;
  activeQuizCount: number;
  postCount: number;
  sessionCount: number;
  avgAttendanceRate: number | null;
}

export interface AtRiskStudentKpi {
  studentId: number;
  studentName: string;
  subjectId: number;
  subjectName: string;
  absences: number;
  totalSessions: number;
}

export interface FacultyKpiSummary {
  subjectActivity: SubjectActivityKpi[];
  atRiskStudents: AtRiskStudentKpi[];
  totalActiveAssistants: number;
  totalActiveStudents: number;
}

export class FacultyAnalyticsRepository {
  constructor(private readonly db: Db) {}

  async getKpiSummary(facultyId: number, sinceDate: Date): Promise<Result<FacultyKpiSummary>> {
    try {
      // 1. Get subjects for this faculty via assistant → facultyId join
      const subjectRows = await this.db
        .select({ id: subjects.id, name: subjects.name })
        .from(subjects)
        .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(assistants.facultyId, facultyId));

      if (subjectRows.length === 0) {
        return Ok({ subjectActivity: [], atRiskStudents: [], totalActiveAssistants: 0, totalActiveStudents: 0 });
      }

      const subjectIds = subjectRows.map(s => s.id);

      // Build an inline SQL array literal for subject IDs
      const subjectIdsSql = sql`ARRAY[${sql.join(subjectIds.map(id => sql`${id}`), sql`, `)}]::int[]`;

      const now = new Date();

      // 2. Count active quizzes per subject (opensAt <= now <= closesAt)
      const quizCounts = await this.db
        .select({ subject_id: quizzes.subject_id, cnt: count() })
        .from(quizzes)
        .where(and(
          sql`${quizzes.subject_id} = ANY(${subjectIdsSql})`,
          lte(quizzes.opensAt, now),
          gte(quizzes.closesAt, now),
        ))
        .groupBy(quizzes.subject_id);

      // 3. Count published posts per subject since sinceDate
      const postCounts = await this.db
        .select({ subject_id: posts.subject_id, cnt: count() })
        .from(posts)
        .where(and(
          sql`${posts.subject_id} = ANY(${subjectIdsSql})`,
          gte(posts.createdAt, sinceDate),
          eq(posts.isPublished, true),
        ))
        .groupBy(posts.subject_id);

      // 4. Count sessions per subject since sinceDate
      const sessionCounts = await this.db
        .select({ subject_id: sessions.subject_id, cnt: count() })
        .from(sessions)
        .where(and(
          sql`${sessions.subject_id} = ANY(${subjectIdsSql})`,
          gte(sessions.createdAt, sinceDate),
        ))
        .groupBy(sessions.subject_id);

      // 5. Active assistants in faculty
      const assistantCountRow = await this.db
        .select({ cnt: count() })
        .from(assistants)
        .where(and(eq(assistants.facultyId, facultyId), eq(assistants.isActive, true)));

      // 6. Active students in faculty
      const studentCountRow = await this.db
        .select({ cnt: count() })
        .from(students)
        .where(and(eq(students.facultyId, facultyId), eq(students.isActive, true)));

      const quizMap    = new Map(quizCounts.map(q    => [q.subject_id, q.cnt]));
      const postMap    = new Map(postCounts.map(p    => [p.subject_id, p.cnt]));
      const sessionMap = new Map(sessionCounts.map(s => [s.subject_id, s.cnt]));

      const subjectActivity: SubjectActivityKpi[] = subjectRows.map(s => ({
        subjectId:        s.id,
        subjectName:      s.name,
        activeQuizCount:  Number(quizMap.get(s.id) ?? 0),
        postCount:        Number(postMap.get(s.id) ?? 0),
        sessionCount:     Number(sessionMap.get(s.id) ?? 0),
        avgAttendanceRate: null,
      }));

      return Ok({
        subjectActivity,
        atRiskStudents:        [],
        totalActiveAssistants: Number(assistantCountRow[0]?.cnt ?? 0),
        totalActiveStudents:   Number(studentCountRow[0]?.cnt ?? 0),
      });
    } catch {
      return Err("Greška pri učitavanju analitike", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
