import { sql } from "drizzle-orm";
import type { CourseHealthSourceActivity, CourseHealthSourceQuiz, CourseHealthSourceSnapshot } from "../../../Domain/dto/courseHealth/CourseHealthDto";
import type { ICourseHealthRepository } from "../../../Domain/repositories/courseHealth/ICourseHealthRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { TenantContext } from "../../tenancy/tenantContext";
import { getDb } from "../../db";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCodeFrom, Ok, type Result } from "../../../shared/result";

interface SubjectAggregateRow {
  id: number | string;
  name: string;
  code: string;
  enrolled_students: number | string;
  published_materials: number | string;
}

interface ActivityAggregateRow {
  activity_id: number | string;
  title: string;
  opens_at: Date | string | null;
  due_at: Date | string | null;
  submissions: number | string;
}

interface QuizAggregateRow {
  quiz_id: number | string;
  title: string;
  opens_at: Date | string | null;
  closes_at: Date | string | null;
  duration_minutes: number | string | null;
  started_attempts: number | string;
  submitted_attempts: number | string;
  abandoned_attempts: number | string;
  answered_questions: number | string;
  wrong_answers: number | string;
}

function rowsOf<T>(result: unknown): T[] {
  return (result as { rows: T[] }).rows;
}

function dateOrNull(value: Date | string | null): Date | null {
  return value === null ? null : new Date(value);
}

/** Read-only, aggregate course-health projection. No learner-level rows leave this repository. */
export class CourseHealthRepository implements ICourseHealthRepository {
  constructor(private readonly logger: ILogger) {}

  async getSubjectSnapshot(subjectId: number, tenant: TenantContext): Promise<Result<CourseHealthSourceSnapshot | null>> {
    const db = getDb(tenant);
    const facultyId = tenant.facultyId;
    const universityId = tenant.universityId;

    try {
      const subjectResult = await db.execute(sql`
        SELECT
          s.id,
          s.name,
          s.code,
          COUNT(DISTINCT ss.student_id)::int AS enrolled_students,
          COUNT(DISTINCT m.id) FILTER (WHERE m.is_published = true)::int AS published_materials
        FROM subjects s
        INNER JOIN assistants owner ON owner.id = s.assistant_id
        LEFT JOIN student_subjects ss ON ss.subject_id = s.id
        LEFT JOIN materials m ON m.subject_id = s.id
        WHERE s.id = ${subjectId}
          AND (${facultyId}::int IS NULL OR owner."facultyId" = ${facultyId})
          AND (${universityId}::int IS NULL OR owner."universityId" = ${universityId})
        GROUP BY s.id, s.name, s.code
      `);
      const subject = rowsOf<SubjectAggregateRow>(subjectResult)[0];
      if (!subject) return Ok(null);

      const activityResult = await db.execute(sql`
        SELECT
          pa.id AS activity_id,
          pa.title,
          pa."uploadsOpenAt" AS opens_at,
          pa."uploadsCloseAt" AS due_at,
          COUNT(DISTINCT sub.student_id)::int AS submissions
        FROM practical_activities pa
        INNER JOIN subjects s ON s.id = pa.subject_id
        INNER JOIN assistants owner ON owner.id = s.assistant_id
        LEFT JOIN activity_submissions sub ON sub.activity_id = pa.id
        WHERE pa.subject_id = ${subjectId}
          AND (${facultyId}::int IS NULL OR owner."facultyId" = ${facultyId})
          AND (${universityId}::int IS NULL OR owner."universityId" = ${universityId})
        GROUP BY pa.id, pa.title, pa."uploadsOpenAt", pa."uploadsCloseAt"
        ORDER BY pa."uploadsCloseAt" DESC NULLS LAST, pa.id DESC
      `);

      const quizResult = await db.execute(sql`
        WITH attempt_aggregate AS (
          SELECT
            qa.quiz_id,
            COUNT(*)::int AS started_attempts,
            COUNT(*) FILTER (WHERE qa."submittedAt" IS NOT NULL)::int AS submitted_attempts,
            COUNT(*) FILTER (
              WHERE qa."submittedAt" IS NULL
                AND (
                  (q."closesAt" IS NOT NULL AND q."closesAt" <= NOW())
                  OR (q."durationMinutes" IS NOT NULL AND qa."startedAt" + make_interval(mins => q."durationMinutes") <= NOW())
                )
            )::int AS abandoned_attempts
          FROM quiz_attempts qa
          INNER JOIN quizzes q ON q.id = qa.quiz_id
          WHERE q.subject_id = ${subjectId}
          GROUP BY qa.quiz_id
        ), scored_answers AS (
          SELECT
            qa.quiz_id,
            aa.id,
            NOT EXISTS (
              SELECT 1
              FROM jsonb_array_elements_text(COALESCE(aa."selectedOptions", '[]'::jsonb)) selected
              LEFT JOIN question_options selected_option
                ON selected_option.id = selected.value::int
               AND selected_option.question_id = aa.question_id
              WHERE COALESCE(selected_option.is_correct, false) = false
            )
            AND NOT EXISTS (
              SELECT 1
              FROM question_options correct_option
              WHERE correct_option.question_id = aa.question_id
                AND correct_option.is_correct = true
                AND NOT COALESCE(aa."selectedOptions", '[]'::jsonb) @> jsonb_build_array(correct_option.id)
            ) AS is_correct
          FROM quiz_attempts qa
          INNER JOIN attempt_answers aa ON aa.attempt_id = qa.id
          INNER JOIN quizzes q ON q.id = qa.quiz_id
          WHERE q.subject_id = ${subjectId}
            AND qa."submittedAt" IS NOT NULL
        ), answer_aggregate AS (
          SELECT
            quiz_id,
            COUNT(*)::int AS answered_questions,
            COUNT(*) FILTER (WHERE is_correct = false)::int AS wrong_answers
          FROM scored_answers
          GROUP BY quiz_id
        )
        SELECT
          q.id AS quiz_id,
          q.title,
          q."opensAt" AS opens_at,
          q."closesAt" AS closes_at,
          q."durationMinutes" AS duration_minutes,
          COALESCE(attempts.started_attempts, 0)::int AS started_attempts,
          COALESCE(attempts.submitted_attempts, 0)::int AS submitted_attempts,
          COALESCE(attempts.abandoned_attempts, 0)::int AS abandoned_attempts,
          COALESCE(answers.answered_questions, 0)::int AS answered_questions,
          COALESCE(answers.wrong_answers, 0)::int AS wrong_answers
        FROM quizzes q
        INNER JOIN subjects s ON s.id = q.subject_id
        INNER JOIN assistants owner ON owner.id = s.assistant_id
        LEFT JOIN attempt_aggregate attempts ON attempts.quiz_id = q.id
        LEFT JOIN answer_aggregate answers ON answers.quiz_id = q.id
        WHERE q.subject_id = ${subjectId}
          AND (${facultyId}::int IS NULL OR owner."facultyId" = ${facultyId})
          AND (${universityId}::int IS NULL OR owner."universityId" = ${universityId})
        ORDER BY q."closesAt" DESC NULLS LAST, q.id DESC
      `);

      const activities: CourseHealthSourceActivity[] = rowsOf<ActivityAggregateRow>(activityResult).map((row) => ({
        activityId: Number(row.activity_id),
        title: row.title,
        opensAt: dateOrNull(row.opens_at),
        dueAt: dateOrNull(row.due_at),
        submissions: Number(row.submissions),
      }));
      const quizzes: CourseHealthSourceQuiz[] = rowsOf<QuizAggregateRow>(quizResult).map((row) => ({
        quizId: Number(row.quiz_id),
        title: row.title,
        opensAt: dateOrNull(row.opens_at),
        closesAt: dateOrNull(row.closes_at),
        durationMinutes: row.duration_minutes === null ? null : Number(row.duration_minutes),
        startedAttempts: Number(row.started_attempts),
        submittedAttempts: Number(row.submitted_attempts),
        abandonedAttempts: Number(row.abandoned_attempts),
        answeredQuestions: Number(row.answered_questions),
        wrongAnswers: Number(row.wrong_answers),
      }));

      return Ok({
        subject: { id: Number(subject.id), name: subject.name, code: subject.code },
        enrolledStudents: Number(subject.enrolled_students),
        publishedMaterials: Number(subject.published_materials),
        activities,
        quizzes,
      });
    } catch (error) {
      this.logger.error("[CourseHealthRepository.getSubjectSnapshot]", error);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }
}
