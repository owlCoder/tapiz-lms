import { eq, and, asc, desc, count, isNull, isNotNull, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  quizAttempts, attemptAnswers,
  questions, questionOptions, students,
} from "../../db/schema";
import { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type {
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  SubmitAnswerDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";

function rowToAttempt(row: typeof quizAttempts.$inferSelect): QuizAttempt {
  const a = Object.assign(new QuizAttempt(), row);
  a.questionOrder = (row.questionOrder as number[]) ?? [];
  a.optionOrders  = (row.optionOrders  as Record<number, number[]>) ?? {};
  a.draftAnswers  = (row.draftAnswers  as Record<number, number[]>) ?? {};
  return a;
}

function scoreAnswer(
  type: string,
  points: number,
  selected: number[],
  correctIds: number[],
): { isCorrect: boolean; earnedPoints: number } {
  if (type === "single" || type === "truefalse") {
    const isCorrect = selected.length === 1 && correctIds.includes(selected[0]);
    return { isCorrect, earnedPoints: isCorrect ? points : 0 };
  }
  const selectedSet = new Set(selected);
  const isCorrect = correctIds.length === selected.length && correctIds.every(id => selectedSet.has(id));
  return { isCorrect, earnedPoints: isCorrect ? points : 0 };
}

export class QuizAttemptRepository implements IQuizAttemptRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async countAttempts(quizId: number, studentId: number): Promise<Result<number>> {
    try {
      const [{ total }] = await this.db
        .select({ total: count() })
        .from(quizAttempts)
        .where(and(
          eq(quizAttempts.quiz_id, quizId),
          eq(quizAttempts.student_id, studentId),
          isNotNull(quizAttempts.submittedAt),
        ));
      return Ok(total);
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.countAttempts]", err);
      return Err("Greška pri brojanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async autoSubmitExpiredAttempts(quizId: number, studentId: number): Promise<Result<void>> {
    try {
      const now = new Date();
      await this.db.execute(sql`
        UPDATE ${quizAttempts}
        SET
          "submittedAt" = ${now},
          score = 0,
          "maxScore" = (
            SELECT COALESCE(SUM(q.points), 0)
            FROM jsonb_array_elements_text(${quizAttempts.questionOrder}) AS elem
            JOIN ${questions} q ON q.id = elem::int
          )
        WHERE
          ${quizAttempts.quiz_id} = ${quizId}
          AND ${quizAttempts.student_id} = ${studentId}
          AND ${quizAttempts.submittedAt} IS NULL
      `);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.autoSubmitExpiredAttempts]", err);
      return Err("Greška pri automatskoj predaji", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createAttempt(
    quizId: number, studentId: number,
    questionOrder: number[], optionOrders: Record<number, number[]>,
  ): Promise<Result<QuizAttempt>> {
    try {
      const [row] = await this.db
        .insert(quizAttempts)
        .values({
          quiz_id:       quizId,
          student_id:    studentId,
          questionOrder: questionOrder as unknown as typeof quizAttempts.$inferInsert["questionOrder"],
          optionOrders:  optionOrders  as unknown as typeof quizAttempts.$inferInsert["optionOrders"],
        })
        .returning();
      return Ok(rowToAttempt(row));
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.createAttempt]", err);
      return Err("Greška pri pokretanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>> {
    try {
      const rows = await this.db
        .select()
        .from(quizAttempts)
        .where(eq(quizAttempts.id, attemptId))
        .limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(rowToAttempt(rows[0]));
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.findAttempt]", err);
      return Err("Greška pri učitavanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>> {
    try {
      const [attempt] = await this.db
        .select()
        .from(quizAttempts)
        .where(eq(quizAttempts.id, attemptId))
        .limit(1);

      if (!attempt) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const questionOrder = (attempt.questionOrder as number[]) ?? [];
      const optionOrders  = (attempt.optionOrders  as Record<number, number[]>) ?? {};

      if (questionOrder.length === 0) return Ok([]);

      const [qRows, optRows] = await Promise.all([
        this.db.select().from(questions)
          .where(inArray(questions.id, questionOrder))
          .orderBy(asc(questions.position)),
        this.db.select().from(questionOptions)
          .where(inArray(questionOptions.question_id, questionOrder))
          .orderBy(asc(questionOptions.position)),
      ]);

      const qMap = new Map(qRows.map(q => [q.id, q]));
      const optsByQ = new Map<number, typeof optRows>();
      for (const o of optRows) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      return Ok(questionOrder.map(id => {
        const q = qMap.get(id)!;
        const opts = optsByQ.get(id) ?? [];
        const optOrder = optionOrders[id] ?? [];
        const orderedOpts = optOrder.length > 0
          ? optOrder.map(oid => opts.find(o => o.id === oid)).filter(Boolean) as typeof opts
          : opts;

        return {
          id:      q.id,
          text:    q.text,
          type:    q.type as "single" | "multiple" | "truefalse",
          points:  q.points,
          options: orderedOpts.map(o => ({ id: o.id, text: o.text, position: o.position })),
        };
      }));
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.findAttemptQuestions]", err);
      return Err("Greška pri učitavanju pitanja za pokušaj", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    try {
      const result = await this.db
        .update(quizAttempts)
        .set({ draftAnswers: answers as unknown as typeof quizAttempts.$inferInsert["draftAnswers"] })
        .where(and(
          eq(quizAttempts.id, attemptId),
          eq(quizAttempts.student_id, studentId),
          isNull(quizAttempts.submittedAt),
        ));
      if ((result.rowCount ?? 0) === 0) {
        return Err("Pokušaj nije pronađen ili je već predat", StatusByCode[ErrorCode.FORBIDDEN]);
      }
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.saveDraft]", err);
      return Err("Greška pri čuvanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async submitAttempt(
    attemptId: number, score: number, maxScore: number,
    answers: SubmitAnswerDto[],
  ): Promise<Result<void>> {
    try {
      await this.db.transaction(async (tx) => {
        await tx
          .update(quizAttempts)
          .set({ submittedAt: new Date(), score, maxScore })
          .where(eq(quizAttempts.id, attemptId));

        if (answers.length > 0) {
          await tx.insert(attemptAnswers).values(
            answers.map(a => ({
              attempt_id:      attemptId,
              question_id:     a.questionId,
              selectedOptions: a.selectedOptions as unknown as typeof attemptAnswers.$inferInsert["selectedOptions"],
            }))
          ).onConflictDoNothing();
        }
      });
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.submitAttempt]", err);
      return Err("Greška pri predaji kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>> {
    try {
      const answers = await this.db
        .select()
        .from(attemptAnswers)
        .where(eq(attemptAnswers.attempt_id, attemptId));

      const questionIds = [...new Set(answers.map(a => a.question_id))];
      if (questionIds.length === 0) return Ok([]);

      const [qRows, optRows] = await Promise.all([
        this.db.select().from(questions).where(inArray(questions.id, questionIds)),
        this.db.select().from(questionOptions).where(inArray(questionOptions.question_id, questionIds)),
      ]);

      const qMap = new Map(qRows.map(q => [q.id, q]));
      const optsByQ = new Map<number, typeof optRows>();
      for (const o of optRows) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      return Ok(answers.flatMap(a => {
        const q = qMap.get(a.question_id);
        if (!q) return [];
        const opts = optsByQ.get(a.question_id) ?? [];
        const selected = (a.selectedOptions as number[]) ?? [];
        const correctIds = opts.filter(o => o.is_correct).map(o => o.id);
        const { isCorrect, earnedPoints } = scoreAnswer(q.type, q.points, selected, correctIds);

        return {
          questionId:      a.question_id,
          questionText:    q.text,
          selectedOptions: selected,
          isCorrect,
          points:          q.points,
          earnedPoints,
          explanation:     q.explanation,
        };
      }));
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.findAttemptAnswers]", err);
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>> {
    if (attemptIds.length === 0) return Ok(new Map());
    try {
      const answers = await this.db
        .select()
        .from(attemptAnswers)
        .where(inArray(attemptAnswers.attempt_id, attemptIds));

      const questionIds = [...new Set(answers.map(a => a.question_id))];
      if (questionIds.length === 0) return Ok(new Map());

      const [allQ, allOpts] = await Promise.all([
        this.db.select().from(questions).where(inArray(questions.id, questionIds)),
        this.db.select().from(questionOptions).where(inArray(questionOptions.question_id, questionIds)),
      ]);

      const qMap = new Map(allQ.map(q => [q.id, q]));
      const optsByQ = new Map<number, typeof allOpts>();
      for (const o of allOpts) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      const map = new Map<number, AttemptAnswerResultDto[]>();
      for (const a of answers) {
        const q = qMap.get(a.question_id)!;
        const opts = optsByQ.get(a.question_id) ?? [];
        const selected = (a.selectedOptions as number[]) ?? [];
        const correctIds = opts.filter(o => o.is_correct).map(o => o.id);
        const { isCorrect, earnedPoints } = scoreAnswer(q.type, q.points, selected, correctIds);

        const dto: AttemptAnswerResultDto = {
          questionId:      a.question_id,
          questionText:    q.text,
          selectedOptions: selected,
          isCorrect,
          points:          q.points,
          earnedPoints,
          explanation:     q.explanation,
        };

        const list = map.get(a.attempt_id);
        if (list) list.push(dto);
        else map.set(a.attempt_id, [dto]);
      }
      return Ok(map);
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.findAttemptAnswersBatch]", err);
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>> {
    try {
      const rows = await this.db
        .select({
          attemptId:      quizAttempts.id,
          studentId:      quizAttempts.student_id,
          score:          quizAttempts.score,
          maxScore:       quizAttempts.maxScore,
          submittedAt:    quizAttempts.submittedAt,
          startedAt:      quizAttempts.startedAt,
          firstName:      students.firstName,
          lastName:       students.lastName,
          indexNumber:    students.indexNumber,
          smer:           students.smer,
          enrollmentYear: students.enrollmentYear,
        })
        .from(quizAttempts)
        .innerJoin(students, eq(students.id, quizAttempts.student_id))
        .where(eq(quizAttempts.quiz_id, quizId))
        .orderBy(desc(quizAttempts.startedAt));

      return Ok(rows.map(r => ({
        attemptId:      r.attemptId,
        studentId:      r.studentId,
        studentName:    `${r.firstName} ${r.lastName}`,
        indexNumber:    String(r.indexNumber),
        smer:           r.smer,
        enrollmentYear: r.enrollmentYear,
        score:          r.score,
        maxScore:       r.maxScore,
        submittedAt:    r.submittedAt,
        startedAt:      r.startedAt,
      })));
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.findSubmissions]", err);
      return Err("Greška pri učitavanju predaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>> {
    try {
      const rows = await this.db
        .select()
        .from(quizAttempts)
        .where(and(eq(quizAttempts.quiz_id, quizId), eq(quizAttempts.student_id, studentId)))
        .orderBy(asc(quizAttempts.startedAt));
      return Ok(rows.map(rowToAttempt));
    } catch (err) {
      this.logger.error("[QuizAttemptRepository.findStudentAttempts]", err);
      return Err("Greška pri učitavanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
