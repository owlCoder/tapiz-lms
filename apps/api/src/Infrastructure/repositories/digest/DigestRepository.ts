import { and, asc, eq, gt, gte, inArray, isNull, lte, notExists, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  assistants, notificationPreferences, quizAttempts, quizzes, scoreCells, scoreColumns, scoreRows, scoreSheets, students, studentSubjects, subjects
} from "../../db/schema";
import type {
  DigestRecipientRow,
  DigestEmailPreferenceRow,
  IDigestRepository,
  StudentDigestDeadlineRow,
  StudentDigestGradeRow,
  StudentDigestRecipientRow,
} from "../../../Domain/repositories/digest/IDigestRepository";
import type { DigestRunCadence } from "../../../Domain/models/DigestCadence";
import { Result, Ok, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { getAppLogger } from "../../logging/appLogger";

export class DigestRepository implements IDigestRepository {
  constructor(private readonly db: Db) {}

  async findStaffRecipients(
    cadence: DigestRunCadence,
    limit: number,
    afterId?: number,
  ): Promise<Result<DigestRecipientRow[]>> {
    try {
      // Filtered at the query level (isActive + digestCadence), preserving the property the
      // weekly-only version had: no getEmailPreferences() round-trip per assistant, so the
      // expensive per-recipient report build downstream only runs for actual recipients.
      const rows = await this.db
        .select({ id: assistants.id, email: assistants.email })
        .from(assistants)
        .where(
          and(
            eq(assistants.isActive, true),
            eq(assistants.digestCadence, cadence),
            sql`NOT EXISTS (
              SELECT 1 FROM notification_preferences np
              WHERE np.recipient_id = ${assistants.id} AND np.recipient_role = 'assistant'
                AND np.category = 'GENERAL' AND np.channel = 'EMAIL' AND np.enabled = FALSE
            )`,
            // Keyset cursor: page forward through the audience instead of re-serving page one.
            afterId === undefined ? undefined : gt(assistants.id, afterId),
          ),
        )
        // Deterministic order, so paging by id is stable and a page boundary cannot skip a row.
        .orderBy(asc(assistants.id))
        .limit(limit);
      return Ok(rows);
    } catch (err) {
      getAppLogger().error("[DigestRepository.findStaffRecipients]", err);
      getAppLogger().error("[DigestRepository.findStaffRecipients]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findStudentRecipients(
    cadence: DigestRunCadence,
    limit: number,
    afterId?: number,
  ): Promise<Result<StudentDigestRecipientRow[]>> {
    try {
      const rows = await this.db
        .select({ id: students.id, email: students.email, firstName: students.firstName })
        .from(students)
        .where(
          and(
            eq(students.isActive, true),
            // Unapproved students have no enrolments worth summarising yet.
            eq(students.isApproved, true),
            eq(students.digestCadence, cadence),
            sql`NOT EXISTS (
              SELECT 1 FROM notification_preferences np
              WHERE np.recipient_id = ${students.id} AND np.recipient_role = 'student'
                AND np.category = 'GENERAL' AND np.channel = 'EMAIL' AND np.enabled = FALSE
            )`,
            // Keyset cursor — see findStaffRecipients.
            afterId === undefined ? undefined : gt(students.id, afterId),
          ),
        )
        .orderBy(asc(students.id))
        .limit(limit);
      return Ok(rows);
    } catch (err) {
      getAppLogger().error("[DigestRepository.findStudentRecipients]", err);
      getAppLogger().error("[DigestRepository.findStudentRecipients]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findEmailPreferences(
    recipientRole: "student" | "assistant",
    recipientIds: number[],
  ): Promise<Result<DigestEmailPreferenceRow[]>> {
    if (recipientIds.length === 0) return Ok([]);
    try {
      const rows = await this.db
        .select({
          recipientId: notificationPreferences.recipient_id,
          category: notificationPreferences.category,
          enabled: notificationPreferences.enabled,
        })
        .from(notificationPreferences)
        .where(and(
          eq(notificationPreferences.recipient_role, recipientRole),
          eq(notificationPreferences.channel, "EMAIL"),
          inArray(notificationPreferences.recipient_id, recipientIds),
        ));
      return Ok(rows as DigestEmailPreferenceRow[]);
    } catch (err) {
      getAppLogger().error("[DigestRepository.findEmailPreferences]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findUpcomingDeadlines(
    studentIds: number[],
    windowDays: number,
  ): Promise<Result<StudentDigestDeadlineRow[]>> {
    if (studentIds.length === 0) return Ok([]);
    try {
      const now = new Date();
      const until = new Date(now.getTime() + windowDays * 24 * 60 * 60 * 1000);

      // One query for every recipient in the run, joined through the student's enrolments.
      // A per-student query here would be an unbounded fan-out against a 20-connection budget.
      const rows = await this.db
        .select({
          studentId: studentSubjects.student_id,
          subjectName: subjects.name,
          title: quizzes.title,
          closesAt: quizzes.closesAt,
        })
        .from(studentSubjects)
        .innerJoin(quizzes, eq(quizzes.subject_id, studentSubjects.subject_id))
        .innerJoin(subjects, eq(subjects.id, studentSubjects.subject_id))
        .where(
          and(
            inArray(studentSubjects.student_id, studentIds),
            // Practice quizzes are self-study with unlimited retries — never a deadline.
            eq(quizzes.isPractice, false),
            // Closing inside the look-ahead window, and not already closed.
            gt(quizzes.closesAt, now),
            lte(quizzes.closesAt, until),
            // Already open, or opening before it closes — an unopened future quiz is not yet an
            // obligation the student can act on.
            or(isNull(quizzes.opensAt), lte(quizzes.opensAt, until)),
            // Suppress anything the student has already submitted: a digest that nags about
            // finished work is worse than no digest.
            notExists(
              this.db
                .select({ one: sql`1` })
                .from(quizAttempts)
                .where(
                  and(
                    eq(quizAttempts.quiz_id, quizzes.id),
                    eq(quizAttempts.student_id, studentSubjects.student_id),
                    sql`${quizAttempts.submittedAt} IS NOT NULL`,
                  ),
                ),
            ),
          ),
        )
        .orderBy(asc(quizzes.closesAt));

      // `closesAt` is non-null by the `gt`/`lte` predicates above; narrow for the DTO.
      return Ok(
        rows.flatMap((r) =>
          r.closesAt
            ? [{ studentId: r.studentId, subjectName: r.subjectName, title: r.title, closesAt: r.closesAt }]
            : [],
        ),
      );
    } catch (err) {
      getAppLogger().error("[DigestRepository.findUpcomingDeadlines]", err);
      getAppLogger().error("[DigestRepository.findUpcomingDeadlines]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findRecentGrades(
    studentIds: number[],
    windowDays: number,
  ): Promise<Result<StudentDigestGradeRow[]>> {
    if (studentIds.length === 0) return Ok([]);
    try {
      const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
      const now = new Date();

      /*
       * Freshness is gated on `score_sheets.updatedAt`, not on the cell itself: `score_cells` has
       * no timestamp column, so "which cells changed since yesterday" is not answerable from this
       * schema. Adding a per-cell timestamp would mean a write-path change on the grading hot path,
       * which is out of scope here.
       *
       * The consequence, stated plainly: when a sheet is touched, every student-visible score on
       * that sheet is treated as new for the recipients on it. That over-reports (a student may see
       * a score they already knew about) but never under-reports, and it cannot leak an unpublished
       * score because the `studentVisible` / `releaseAt` gate below is applied independently of
       * freshness. Over-reporting a known score is a much cheaper failure than silently missing a
       * new one.
       */
      const rows = await this.db
        .select({
          studentId: scoreRows.studentId,
          subjectName: subjects.name,
          columnName: scoreColumns.name,
          value: scoreCells.value,
          maxPoints: scoreColumns.maxPoints,
        })
        .from(scoreCells)
        .innerJoin(scoreRows, eq(scoreRows.id, scoreCells.row_id))
        .innerJoin(scoreColumns, eq(scoreColumns.id, scoreCells.column_id))
        .innerJoin(scoreSheets, eq(scoreSheets.id, scoreRows.sheet_id))
        .innerJoin(subjects, eq(subjects.id, scoreSheets.subject_id))
        .where(
          and(
            inArray(scoreRows.studentId, studentIds),
            eq(scoreSheets.isActive, true),
            gte(scoreSheets.updatedAt, since),
            // Student-facing publication gate — the same two conditions the student sheet view
            // applies. Never send a score the student cannot already see in the app.
            eq(scoreColumns.studentVisible, true),
            or(isNull(scoreColumns.releaseAt), lte(scoreColumns.releaseAt, now)),
          ),
        )
        .orderBy(asc(subjects.name), asc(scoreColumns.position));

      // Cells are free-text `varchar`; only numeric ones are meaningful in a digest. A blank or
      // non-numeric cell means "not graded yet" and is dropped rather than rendered as 0.
      return Ok(
        rows.flatMap((r) => {
          if (r.studentId === null) return [];
          const points = Number(r.value);
          if (r.value === null || r.value.trim() === "" || !Number.isFinite(points)) return [];
          return [
            {
              studentId: r.studentId,
              subjectName: r.subjectName,
              columnName: r.columnName,
              points,
              maxPoints: r.maxPoints ?? null,
            },
          ];
        }),
      );
    } catch (err) {
      getAppLogger().error("[DigestRepository.findRecentGrades]", err);
      getAppLogger().error("[DigestRepository.findRecentGrades]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
