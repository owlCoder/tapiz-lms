import { eq, and, asc, desc, count, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizzes, quizQuestions, questions, questionOptions } from "../../db/schema";
import { Quiz } from "../../../Domain/models/Quiz";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type {
  QuizSummaryDto,
  QuizDetailDto,
  CreateQuizDto,
  UpdateQuizDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";

function getQuizStatus(opensAt: Date | null, closesAt: Date | null): "draft" | "open" | "closed" {
  const now = new Date();
  if (opensAt && now < opensAt) return "draft";
  if (closesAt && now > closesAt) return "closed";
  return "open";
}

function rowToQuiz(row: typeof quizzes.$inferSelect): Quiz {
  return Object.assign(new Quiz(), row);
}

export class QuizSetupRepository implements IQuizReadRepository, IQuizWriteRepository {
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
      this.logger.error("[QuizSetupRepository.findBySubject]", err);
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
      this.logger.error("[QuizSetupRepository.findBySubjectPaged]", err);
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
      this.logger.error("[QuizSetupRepository.findById]", err);
      return Err("Greška pri učitavanju kviza", StatusByCode[ErrorCode.INTERNAL]);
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
      this.logger.error("[QuizSetupRepository.isOwner]", err);
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findQuizQuestionsWithOptions(quizId: number): Promise<Result<QuestionDetailDto[]>> {
    try {
      const qRows = await this.db
        .select({
          id:       questions.id,
          text:     questions.text,
          type:     questions.type,
          points:   questions.points,
          explanation: questions.explanation,
          position: questions.position,
        })
        .from(quizQuestions)
        .innerJoin(questions, eq(questions.id, quizQuestions.question_id))
        .where(eq(quizQuestions.quiz_id, quizId))
        .orderBy(asc(quizQuestions.position));

      if (qRows.length === 0) return Ok([]);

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

      return Ok(qRows.map(q => ({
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
      })));
    } catch (err) {
      this.logger.error("[QuizSetupRepository.findQuizQuestionsWithOptions]", err);
      return Err("Greška pri učitavanju pitanja kviza", StatusByCode[ErrorCode.INTERNAL]);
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
      this.logger.error("[QuizSetupRepository.create]", err);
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
      this.logger.error("[QuizSetupRepository.update]", err);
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
      this.logger.error("[QuizSetupRepository.delete]", err);
      return Err("Greška pri brisanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
