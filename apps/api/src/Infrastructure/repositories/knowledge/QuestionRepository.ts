import { eq, and, asc, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questions, questionOptions, questionTagAssignments } from "../../db/schema";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type {
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import { MessageCode } from "../../../shared/errorCode";
import { Ok, type Result, ErrCode, ErrCodeFrom } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { mapQuestionDetailDto, loadOptionsByQuestion } from "./questionRowMapper";
import {
  buildBulkQuestions, hasStartedAttempts, insertQuestionOptions, invalidateQuizCaches, linkedQuizIds, loadPagedQuestionDetails, loadQuestionTags
} from "./questionRepositoryHelpers";
import { deleteAndReturn, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class QuestionRepository implements IQuestionRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async addQuestion(bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    try {
      const [{ maxPos }] = await this.db
        .select({ maxPos: sql<number>`COALESCE(MAX(${questions.position}), -1) + 1` })
        .from(questions)
        .where(eq(questions.bank_id, bankId));

      const qRow = await insertAndReturn(this.db, questions, {
          bank_id:     bankId,
          text:        dto.text,
          type:        dto.type,
          points:      dto.points,
          explanation: dto.explanation ?? null,
          position:    maxPos,
        });

      const optRows = await insertQuestionOptions(this.db, qRow.id, dto.options);

      return Ok(mapQuestionDetailDto(qRow, optRows));
    } catch (err) {
      this.logger.error("[QuestionRepository.addQuestion]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async addQuestionsBulk(bankId: number, inputQuestions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>> {
    if (inputQuestions.length === 0) return Ok([]);
    try {
      return Ok(await buildBulkQuestions(this.db, bankId, inputQuestions));
    } catch (err) {
      this.logger.error("[QuestionRepository.addQuestionsBulk]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async updateQuestion(bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    try {
      if (await hasStartedAttempts(this.db, questionId)) {
        return ErrCode(MessageCode.QUESTION_LOCKED);
      }
      const linkedQuizIdsForQuestion = await linkedQuizIds(this.db, questionId);

      const values: Partial<typeof questions.$inferInsert> = {};
      if (dto.text        !== undefined) values.text        = dto.text;
      if (dto.type        !== undefined) values.type        = dto.type;
      if (dto.points      !== undefined) values.points      = dto.points;
      if (dto.explanation !== undefined) values.explanation = dto.explanation ?? null;

      const [qRow] = await updateAndReturn(this.db, questions, values,
        and(eq(questions.id, questionId), eq(questions.bank_id, bankId))!);

      if (!qRow) return ErrCode(MessageCode.QUESTION_NOT_FOUND);

      if (dto.options !== undefined) {
        await this.db.delete(questionOptions).where(eq(questionOptions.question_id, questionId));
        if (dto.options.length > 0) {
          await this.db.insert(questionOptions).values(
            dto.options.map((o, i) => ({
              question_id: questionId,
              text:        o.text,
              is_correct:  o.is_correct,
              position:    i,
            }))
          );
        }
      }

      const optRows = await this.db
        .select()
        .from(questionOptions)
        .where(eq(questionOptions.question_id, questionId))
        .orderBy(asc(questionOptions.position));

      invalidateQuizCaches(linkedQuizIdsForQuestion).catch(() => {});
      return Ok(mapQuestionDetailDto(qRow, optRows));
    } catch (err) {
      this.logger.error("[QuestionRepository.updateQuestion]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async deleteQuestion(bankId: number, questionId: number): Promise<Result<boolean>> {
    try {
      if (await hasStartedAttempts(this.db, questionId)) {
        return ErrCode(MessageCode.QUESTION_LOCKED);
      }
      const linkedQuizIdsForQuestion = await linkedQuizIds(this.db, questionId);
      const result = await deleteAndReturn(this.db, questions, and(eq(questions.id, questionId), eq(questions.bank_id, bankId))!);
      invalidateQuizCaches(linkedQuizIdsForQuestion).catch(() => {});
      return Ok(result.length > 0);
    } catch (err) {
      this.logger.error("[QuestionRepository.deleteQuestion]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async drawRandom(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>> {
    try {
      const drawn = await this.db
        .select({ id: questions.id, text: questions.text, type: questions.type, points: questions.points })
        .from(questions)
        .where(eq(questions.bank_id, bankId))
        .orderBy(sql`RAND()`)
        .limit(count);

      if (drawn.length === 0) return Ok([]);

      const questionIds = drawn.map((question) => question.id);
      const tagsByQuestion = await loadQuestionTags(this.db, questionIds);

      return Ok(drawn.map(q => ({
        id:     q.id,
        text:   q.text,
        type:   q.type as "single" | "multiple" | "truefalse",
        points: q.points,
        tags:   tagsByQuestion.get(q.id) ?? [],
      })));
    } catch (err) {
      this.logger.error("[QuestionRepository.drawRandom]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async drawByBankAndTags(bankId: number, tagIds: number[], count: number): Promise<Result<QuestionDrawDto[]>> {
    try {
      let whereClause = eq(questions.bank_id, bankId);
      if (tagIds.length > 0) {
        const taggedIds = await this.db
          .selectDistinct({ id: questionTagAssignments.question_id })
          .from(questionTagAssignments)
          .where(inArray(questionTagAssignments.tag_id, tagIds));
        const taggedIdList = taggedIds.map((r) => r.id);
        if (taggedIdList.length === 0) return Ok([]);
        whereClause = and(whereClause, inArray(questions.id, taggedIdList))!;
      }

      const drawn = await this.db
        .select({ id: questions.id, text: questions.text, type: questions.type, points: questions.points })
        .from(questions)
        .where(whereClause)
        .orderBy(sql`RAND()`)
        .limit(count);

      if (drawn.length === 0) return Ok([]);

      const questionIds = drawn.map((question) => question.id);
      const tagsByQuestion = await loadQuestionTags(this.db, questionIds);

      return Ok(drawn.map(q => ({
        id:     q.id,
        text:   q.text,
        type:   q.type as "single" | "multiple" | "truefalse",
        points: q.points,
        tags:   tagsByQuestion.get(q.id) ?? [],
      })));
    } catch (err) {
      this.logger.error("[QuestionRepository.drawByBankAndTags]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  /** The subjects whose banks hold these questions, for authorization. */
  async findBankIdsByQuestionIds(ids: number[]): Promise<Result<number[]>> {
    if (ids.length === 0) return Ok([]);
    try {
      const rows = await this.db.selectDistinct({ bankId: questions.bank_id }).from(questions)
        .where(inArray(questions.id, ids));
      return Ok(rows.map((row) => row.bankId));
    } catch (err) {
      this.logger.error("[QuestionRepository.findBankIdsByQuestionIds]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  /**
   * Bank-scoped variant of `findQuestionsByIds`. The `bank_id` predicate is the security
   * boundary, not an optimization: it is what stops a caller who owns one bank from reading
   * another bank's questions (and therefore its correct answers) by passing foreign ids.
   */
  async findQuestionsByIdsInBank(bankId: number, ids: number[]): Promise<Result<QuestionDetailDto[]>> {
    if (ids.length === 0) return Ok([]);
    try {
      const filtered = await this.db.select().from(questions)
        .where(and(eq(questions.bank_id, bankId), inArray(questions.id, ids)))
        .orderBy(asc(questions.position));

      if (filtered.length === 0) return Ok([]);

      // Options are loaded for the surviving questions only, in one query.
      const optsByQ = await loadOptionsByQuestion(this.db, filtered.map((q) => q.id));
      return Ok(filtered.map(q => mapQuestionDetailDto(q, optsByQ.get(q.id) ?? [])));
    } catch (err) {
      this.logger.error("[QuestionRepository.findQuestionsByIdsInBank]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findQuestionsPaged(bankId: number, query: PageQuery & { search?: string }): Promise<Result<PageResult<QuestionDetailDto>>> {
    try {
      return Ok(await loadPagedQuestionDetails(this.db, bankId, query));
    } catch (err) {
      this.logger.error("[QuestionRepository.findQuestionsPaged]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findQuestionsByIds(ids: number[]): Promise<Result<QuestionDetailDto[]>> {
    if (ids.length === 0) return Ok([]);
    try {
      const [filtered, optsByQ] = await Promise.all([
        this.db.select().from(questions)
          .where(inArray(questions.id, ids))
          .orderBy(asc(questions.position)),
        loadOptionsByQuestion(this.db, ids),
      ]);

      return Ok(filtered.map(q => mapQuestionDetailDto(q, optsByQ.get(q.id) ?? [])));
    } catch (err) {
      this.logger.error("[QuestionRepository.findQuestionsByIds]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
