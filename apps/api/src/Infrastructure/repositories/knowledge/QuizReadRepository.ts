import { eq, asc, desc, count, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizzes, quizQuestions, questions, questionOptions } from "../../db/schema";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type {
  QuizSummaryDto,
  QuizDetailDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { getOrSet } from "../../cache/cacheHelper";
import { QUIZ_CACHE_TTL_S, quizQuestionsKey } from "../../cache/quizCacheKeys";

function getQuizStatus(opensAt: Date | null, closesAt: Date | null): "draft" | "open" | "closed" {
  const now = new Date();
  if (opensAt && now < opensAt) return "draft";
  if (closesAt && now > closesAt) return "closed";
  return "open";
}

export class QuizReadRepository implements IQuizReadRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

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
          showDetailedResults: quizzes.showDetailedResults,
          createdAt:        quizzes.createdAt,
          questionCount:    count(quizQuestions.id),
          drawCount:        quizzes.drawCount,
          drawMode:         quizzes.drawMode,
          isPractice:       quizzes.isPractice,
          lockdownMode:     quizzes.lockdownMode,
        })
        .from(quizzes)
        .leftJoin(quizQuestions, eq(quizQuestions.quiz_id, quizzes.id))
        .where(eq(quizzes.subject_id, subjectId))
        .groupBy(quizzes.id)
        .orderBy(desc(quizzes.createdAt));

      return Ok(rows.map(r => ({
        ...r,
        drawCount:        r.drawCount ?? null,
        drawMode:         r.drawMode as "fixed" | "bank",
        isPractice:       r.isPractice,
        lockdownMode:     r.lockdownMode,
        showResultsAfter: r.showResultsAfter as "submission" | "closing",
        status: getQuizStatus(r.opensAt, r.closesAt),
      })));
    } catch (err) {
      this.logger.error("[QuizReadRepository.findBySubject]", err);
      return Err("Greška pri učitavanju kvizova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>> {
    try {
      const [[{ total }], rows] = await Promise.all([
        this.db
          .select({ total: sql<number>`count(distinct ${quizzes.id})` })
          .from(quizzes)
          .where(eq(quizzes.subject_id, subjectId)),
        this.db
          .select({
            id:               quizzes.id,
            title:            quizzes.title,
            subject_id:       quizzes.subject_id,
            opensAt:          quizzes.opensAt,
            closesAt:         quizzes.closesAt,
            durationMinutes:  quizzes.durationMinutes,
            maxAttempts:      quizzes.maxAttempts,
            showResultsAfter: quizzes.showResultsAfter,
            showDetailedResults: quizzes.showDetailedResults,
            createdAt:        quizzes.createdAt,
            questionCount:    count(quizQuestions.id),
            drawCount:        quizzes.drawCount,
            drawMode:         quizzes.drawMode,
          isPractice:       quizzes.isPractice,
          lockdownMode:     quizzes.lockdownMode,
          })
          .from(quizzes)
          .leftJoin(quizQuestions, eq(quizQuestions.quiz_id, quizzes.id))
          .where(eq(quizzes.subject_id, subjectId))
          .groupBy(quizzes.id)
          .orderBy(desc(quizzes.createdAt))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ]);

      const totalNum = Number(total);
      return Ok({
        data: rows.map(r => ({
          ...r,
          drawCount:        r.drawCount ?? null,
          drawMode:         r.drawMode as "fixed" | "bank",
        isPractice:       r.isPractice,
        lockdownMode:     r.lockdownMode,
          showResultsAfter: r.showResultsAfter as "submission" | "closing",
          status: getQuizStatus(r.opensAt, r.closesAt),
        })),
        total: totalNum,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(totalNum / query.limit),
      });
    } catch (err) {
      this.logger.error("[QuizReadRepository.findBySubjectPaged]", err);
      return Err("Greška pri učitavanju kvizova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<QuizDetailDto | null>> {
    try {
      const rows = await this.db.select().from(quizzes).where(eq(quizzes.id, id)).limit(1);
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
        showDetailedResults: q.showDetailedResults,
        scoreColumnId:    q.scoreColumnId,
        penaltyPercent:   q.penaltyPercent ?? null,
        drawCount:        q.drawCount ?? null,
        drawMode:         q.drawMode as "fixed" | "bank",
        isPractice:       q.isPractice,
        lockdownMode:     q.lockdownMode,
        drawBankId:       q.drawBankId,
        drawTagIds:       (q.drawTagIds as number[] | null) ?? null,
        questionCount:    questionIds.length,
        questionIds,
        status:           getQuizStatus(q.opensAt, q.closesAt),
        createdAt:        q.createdAt,
        updatedAt:        q.updatedAt,
      });
    } catch (err) {
      this.logger.error("[QuizReadRepository.findById]", err);
      return Err("Greška pri učitavanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // Access = the assistant is assigned to the quiz's subject (owner or co-assistant), so
  // co-assistants can read results/analytics and edit shared quizzes just like the owner.
  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db.execute(sql`
        SELECT 1 FROM quizzes q
        WHERE q.id = ${id}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = q.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = q.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return Ok(rows.rows.length > 0);
    } catch (err) {
      this.logger.error("[QuizReadRepository.isOwner]", err);
      return ErrCode(MessageCode.ACCESS_CHECK_FAILED);
    }
  }

  async findQuizQuestionsWithOptions(quizId: number): Promise<Result<QuestionDetailDto[]>> {
    try {
      const data = await getOrSet(
        quizQuestionsKey(quizId),
        QUIZ_CACHE_TTL_S,
        () => this._fetchQuizQuestionsWithOptions(quizId),
      );
      return Ok(data);
    } catch (err) {
      this.logger.error("[QuizReadRepository.findQuizQuestionsWithOptions]", err);
      return Err("Greška pri učitavanju pitanja kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  private async _fetchQuizQuestionsWithOptions(quizId: number): Promise<QuestionDetailDto[]> {
    const qRows = await this.db
      .select({
        id:          questions.id,
        text:        questions.text,
        type:        questions.type,
        points:      questions.points,
        explanation: questions.explanation,
        position:    questions.position,
      })
      .from(quizQuestions)
      .innerJoin(questions, eq(questions.id, quizQuestions.question_id))
      .where(eq(quizQuestions.quiz_id, quizId))
      .orderBy(asc(quizQuestions.position));

    if (qRows.length === 0) return [];

    const questionIds = qRows.map(q => q.id);
    const optRows = await this.db
      .select()
      .from(questionOptions)
      .where(inArray(questionOptions.question_id, questionIds))
      .orderBy(asc(questionOptions.position));

    const optsByQ = new Map<number, typeof optRows>();
    for (const o of optRows) {
      const list = optsByQ.get(o.question_id) ?? [];
      list.push(o);
      optsByQ.set(o.question_id, list);
    }

    return qRows.map(q => ({
      id:          q.id,
      text:        q.text,
      type:        q.type as "single" | "multiple" | "truefalse",
      points:      q.points,
      explanation: q.explanation,
      position:    q.position,
      options:     (optsByQ.get(q.id) ?? []).map(o => ({
        id:         o.id,
        text:       o.text,
        is_correct: o.is_correct,
        position:   o.position,
      })),
    }));
  }
}
