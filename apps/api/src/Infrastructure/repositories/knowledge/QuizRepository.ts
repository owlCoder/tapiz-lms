import { eq, and, asc, desc, count, isNull, isNotNull, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  quizzes, quizQuestions, quizAttempts, attemptAnswers,
  questions, questionOptions, students,
} from "../../db/schema";
import { Quiz } from "../../../Domain/models/Quiz";
import { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { IQuizRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizRepository";
import type {
  QuizSummaryDto,
  QuizDetailDto,
  CreateQuizDto,
  UpdateQuizDto,
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  SubmitAnswerDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import { getAppLogger } from "../../logging/appLogger";

function getQuizStatus(opensAt: Date | null, closesAt: Date | null): "draft" | "open" | "closed" {
  const now = new Date();
  if (opensAt && now < opensAt) return "draft";
  if (closesAt && now > closesAt) return "closed";
  return "open";
}

function rowToQuiz(row: typeof quizzes.$inferSelect): Quiz {
  return Object.assign(new Quiz(), row);
}

function rowToAttempt(row: typeof quizAttempts.$inferSelect): QuizAttempt {
  const a = Object.assign(new QuizAttempt(), row);
  a.questionOrder = (row.questionOrder as number[]) ?? [];
  a.optionOrders = (row.optionOrders as Record<number, number[]>) ?? {};
  return a;
}

export class QuizRepository implements IQuizRepository {
  constructor(private readonly db: Db) {}

  async findBySubject(subjectId: number): Promise<Result<QuizSummaryDto[]>> {
    try {
      const rows = await this.db
        .select({
          id:               quizzes.id,
          title:            quizzes.title,
          subject_id:       quizzes.subject_id,
          opensAt:          quizzes.opensAt,
          closesAt:         quizzes.closesAt,
          durationMinutes:  quizzes.durationMinutes,
          maxAttempts:      quizzes.maxAttempts,
          showResultsAfter: quizzes.showResultsAfter,
          createdAt:        quizzes.createdAt,
          questionCount:    count(quizQuestions.id),
        })
        .from(quizzes)
        .leftJoin(quizQuestions, eq(quizQuestions.quiz_id, quizzes.id))
        .where(eq(quizzes.subject_id, subjectId))
        .groupBy(quizzes.id)
        .orderBy(desc(quizzes.createdAt));

      return Ok(rows.map(r => ({
        ...r,
        showResultsAfter: r.showResultsAfter as "submission" | "closing",
        status: getQuizStatus(r.opensAt, r.closesAt),
      })));
    } catch (err) {
      getAppLogger().error("[QuizRepository.findBySubject]", err);
      return Err("Greška pri učitavanju kvizova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>> {
    try {
      const [{ total }] = await this.db
        .select({ total: sql<number>`count(distinct ${quizzes.id})` })
        .from(quizzes)
        .where(eq(quizzes.subject_id, subjectId));

      const rows = await this.db
        .select({
          id:               quizzes.id,
          title:            quizzes.title,
          subject_id:       quizzes.subject_id,
          opensAt:          quizzes.opensAt,
          closesAt:         quizzes.closesAt,
          durationMinutes:  quizzes.durationMinutes,
          maxAttempts:      quizzes.maxAttempts,
          showResultsAfter: quizzes.showResultsAfter,
          createdAt:        quizzes.createdAt,
          questionCount:    count(quizQuestions.id),
        })
        .from(quizzes)
        .leftJoin(quizQuestions, eq(quizQuestions.quiz_id, quizzes.id))
        .where(eq(quizzes.subject_id, subjectId))
        .groupBy(quizzes.id)
        .orderBy(desc(quizzes.createdAt))
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);

      const totalNum = Number(total);
      return Ok({
        data: rows.map(r => ({
          ...r,
          showResultsAfter: r.showResultsAfter as "submission" | "closing",
          status: getQuizStatus(r.opensAt, r.closesAt),
        })),
        total: totalNum,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(totalNum / query.limit),
      });
    } catch (err) {
      getAppLogger().error("[QuizRepository.findBySubjectPaged]", err);
      return Err("Greška pri učitavanju kvizova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<QuizDetailDto | null>> {
    try {
      const rows = await this.db
        .select()
        .from(quizzes)
        .where(eq(quizzes.id, id))
        .limit(1);

      if (!rows[0]) return Ok(null);
      const q = rows[0];

      const questionRows = await this.db
        .select({ question_id: quizQuestions.question_id })
        .from(quizQuestions)
        .where(eq(quizQuestions.quiz_id, id))
        .orderBy(asc(quizQuestions.position));

      const questionIds = questionRows.map(r => r.question_id);

      return Ok({
        id:               q.id,
        title:            q.title,
        subject_id:       q.subject_id,
        opensAt:          q.opensAt,
        closesAt:         q.closesAt,
        durationMinutes:  q.durationMinutes,
        maxAttempts:      q.maxAttempts,
        shuffleQuestions: q.shuffleQuestions,
        shuffleOptions:   q.shuffleOptions,
        showResultsAfter: q.showResultsAfter as "submission" | "closing",
        scoreColumnId:    q.scoreColumnId,
        penaltyPercent:   q.penaltyPercent ?? null,
        questionCount:    questionIds.length,
        questionIds,
        status:           getQuizStatus(q.opensAt, q.closesAt),
        createdAt:        q.createdAt,
        updatedAt:        q.updatedAt,
      });
    } catch (err) {
      getAppLogger().error("[QuizRepository.findById]", err);
      return Err("Greška pri učitavanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    try {
      const [row] = await this.db
        .insert(quizzes)
        .values({
          title:            dto.title,
          subject_id:       subjectId,
          assistant_id:     assistantId,
          opensAt:          dto.opensAt ? new Date(dto.opensAt) : null,
          closesAt:         dto.closesAt ? new Date(dto.closesAt) : null,
          durationMinutes:  dto.durationMinutes ?? null,
          maxAttempts:      dto.maxAttempts ?? 1,
          shuffleQuestions: dto.shuffleQuestions ?? false,
          shuffleOptions:   dto.shuffleOptions ?? false,
          showResultsAfter: dto.showResultsAfter ?? "submission",
          scoreColumnId:    dto.scoreColumnId ?? null,
          penaltyPercent:   dto.penaltyPercent ?? null,
        })
        .returning();

      if (dto.questionIds.length > 0) {
        await this.db.insert(quizQuestions).values(
          dto.questionIds.map((qId, i) => ({
            quiz_id:     row.id,
            question_id: qId,
            position:    i,
          }))
        );
      }

      return Ok(rowToQuiz(row));
    } catch (err) {
      getAppLogger().error("[QuizRepository.create]", err);
      return Err("Greška pri kreiranju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    try {
      const values: Partial<typeof quizzes.$inferInsert> = { updatedAt: new Date() };
      if (dto.title            !== undefined) values.title            = dto.title;
      if (dto.opensAt          !== undefined) values.opensAt          = dto.opensAt ? new Date(dto.opensAt) : null;
      if (dto.closesAt         !== undefined) values.closesAt         = dto.closesAt ? new Date(dto.closesAt) : null;
      if (dto.durationMinutes  !== undefined) values.durationMinutes  = dto.durationMinutes;
      if (dto.maxAttempts      !== undefined) values.maxAttempts      = dto.maxAttempts;
      if (dto.shuffleQuestions !== undefined) values.shuffleQuestions = dto.shuffleQuestions;
      if (dto.shuffleOptions   !== undefined) values.shuffleOptions   = dto.shuffleOptions;
      if (dto.showResultsAfter !== undefined) values.showResultsAfter = dto.showResultsAfter;
      if (dto.scoreColumnId    !== undefined) values.scoreColumnId    = dto.scoreColumnId;
      if (dto.penaltyPercent   !== undefined) values.penaltyPercent   = dto.penaltyPercent ?? null;

      const [row] = await this.db
        .update(quizzes)
        .set(values)
        .where(and(eq(quizzes.id, id), eq(quizzes.assistant_id, assistantId)))
        .returning();

      if (!row) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

      if (dto.questionIds !== undefined) {
        await this.db.delete(quizQuestions).where(eq(quizQuestions.quiz_id, id));
        if (dto.questionIds.length > 0) {
          await this.db.insert(quizQuestions).values(
            dto.questionIds.map((qId, i) => ({ quiz_id: id, question_id: qId, position: i }))
          );
        }
      }

      return Ok(rowToQuiz(row));
    } catch (err) {
      getAppLogger().error("[QuizRepository.update]", err);
      return Err("Greška pri ažuriranju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(quizzes)
        .where(and(eq(quizzes.id, id), eq(quizzes.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch (err) {
      getAppLogger().error("[QuizRepository.delete]", err);
      return Err("Greška pri brisanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ id: quizzes.id })
        .from(quizzes)
        .where(and(eq(quizzes.id, id), eq(quizzes.assistant_id, assistantId)))
        .limit(1);
      return Ok(rows.length > 0);
    } catch (err) {
      getAppLogger().error("[QuizRepository.isOwner]", err);
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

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
      getAppLogger().error("[QuizRepository.countAttempts]", err);
      return Err("Greška pri brojanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async autoSubmitExpiredAttempts(quizId: number, studentId: number): Promise<Result<void>> {
    try {
      const now = new Date();
      const unsubmitted = await this.db
        .select()
        .from(quizAttempts)
        .where(and(
          eq(quizAttempts.quiz_id, quizId),
          eq(quizAttempts.student_id, studentId),
          isNull(quizAttempts.submittedAt),
        ));

      for (const attempt of unsubmitted) {
        const order = (attempt.questionOrder as number[]) ?? [];
        const allQ = await this.db
          .select({ id: questions.id, points: questions.points })
          .from(questions)
          .where(inArray(questions.id, order.length > 0 ? order : [-1]));

        const maxScore = allQ.reduce((s, q) => s + q.points, 0);
        await this.db
          .update(quizAttempts)
          .set({ submittedAt: now, score: 0, maxScore })
          .where(eq(quizAttempts.id, attempt.id));
      }
      return Ok(undefined);
    } catch (err) {
      getAppLogger().error("[QuizRepository.autoSubmitExpiredAttempts]", err);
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
          quiz_id:      quizId,
          student_id:   studentId,
          questionOrder: questionOrder as unknown as typeof quizAttempts.$inferInsert["questionOrder"],
          optionOrders:  optionOrders as unknown as typeof quizAttempts.$inferInsert["optionOrders"],
        })
        .returning();
      return Ok(rowToAttempt(row));
    } catch (err) {
      getAppLogger().error("[QuizRepository.createAttempt]", err);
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
      getAppLogger().error("[QuizRepository.findAttempt]", err);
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
      const optionOrders = (attempt.optionOrders as Record<number, number[]>) ?? {};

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
      const orderedQ = questionOrder.map(id => qMap.get(id)).filter(Boolean) as typeof qRows;

      return Ok(orderedQ.map(q => {
        const optOrder = optionOrders[q.id] ?? [];
        const opts = optRows.filter(o => o.question_id === q.id);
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
      getAppLogger().error("[QuizRepository.findAttemptQuestions]", err);
      return Err("Greška pri učitavanju pitanja za pokušaj", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async submitAttempt(
    attemptId: number, score: number, maxScore: number,
    answers: SubmitAnswerDto[],
  ): Promise<Result<void>> {
    try {
      await this.db
        .update(quizAttempts)
        .set({ submittedAt: new Date(), score, maxScore })
        .where(eq(quizAttempts.id, attemptId));

      if (answers.length > 0) {
        await this.db.insert(attemptAnswers).values(
          answers.map(a => ({
            attempt_id:      attemptId,
            question_id:     a.questionId,
            selectedOptions: a.selectedOptions as unknown as typeof attemptAnswers.$inferInsert["selectedOptions"],
          }))
        ).onConflictDoNothing();
      }

      return Ok(undefined);
    } catch (err) {
      getAppLogger().error("[QuizRepository.submitAttempt]", err);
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

        let isCorrect = false;
        let earnedPoints = 0;

        if (q.type === "single" || q.type === "truefalse") {
          isCorrect = selected.length === 1 && correctIds.includes(selected[0]);
          earnedPoints = isCorrect ? q.points : 0;
        } else {
          const selectedSet = new Set(selected);
          isCorrect = correctIds.length === selected.length &&
            correctIds.every(id => selectedSet.has(id));
          earnedPoints = isCorrect ? q.points : 0;
        }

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
      getAppLogger().error("[QuizRepository.findAttemptAnswers]", err);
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

      const map = new Map<number, AttemptAnswerResultDto[]>();
      for (const a of answers) {
        const q = allQ.find(q => q.id === a.question_id)!;
        const opts = allOpts.filter(o => o.question_id === a.question_id);
        const selected = (a.selectedOptions as number[]) ?? [];
        const correctIds = opts.filter(o => o.is_correct).map(o => o.id);

        let isCorrect = false;
        let earnedPoints = 0;
        if (q.type === "single" || q.type === "truefalse") {
          isCorrect = selected.length === 1 && correctIds.includes(selected[0]);
          earnedPoints = isCorrect ? q.points : 0;
        } else {
          const selectedSet = new Set(selected);
          isCorrect = correctIds.length === selected.length && correctIds.every(id => selectedSet.has(id));
          earnedPoints = isCorrect ? q.points : 0;
        }

        const dto: AttemptAnswerResultDto = {
          questionId: a.question_id, questionText: q.text,
          selectedOptions: selected, isCorrect, points: q.points,
          earnedPoints, explanation: q.explanation,
        };

        const list = map.get(a.attempt_id);
        if (list) list.push(dto);
        else map.set(a.attempt_id, [dto]);
      }
      return Ok(map);
    } catch (err) {
      getAppLogger().error("[QuizRepository.findAttemptAnswersBatch]", err);
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>> {
    try {
      const rows = await this.db
        .select({
          attemptId:   quizAttempts.id,
          studentId:   quizAttempts.student_id,
          score:       quizAttempts.score,
          maxScore:    quizAttempts.maxScore,
          submittedAt: quizAttempts.submittedAt,
          startedAt:   quizAttempts.startedAt,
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
      getAppLogger().error("[QuizRepository.findSubmissions]", err);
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
      getAppLogger().error("[QuizRepository.findStudentAttempts]", err);
      return Err("Greška pri učitavanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getQuizQuestionIds(quizId: number): Promise<Result<number[]>> {
    try {
      const rows = await this.db
        .select({ question_id: quizQuestions.question_id })
        .from(quizQuestions)
        .where(eq(quizQuestions.quiz_id, quizId))
        .orderBy(asc(quizQuestions.position));
      return Ok(rows.map(r => r.question_id));
    } catch (err) {
      getAppLogger().error("[QuizRepository.getQuizQuestionIds]", err);
      return Err("Greška pri učitavanju pitanja kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
