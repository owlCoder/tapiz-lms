import { eq, and, asc, count, inArray, ilike, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questions, questionOptions, questionTagAssignments, questionTags, quizAttempts, quizQuestions } from "../../db/schema";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type {
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { mapQuestionDetailDto, loadOptionsByQuestion } from "./questionRowMapper";
import { invalidate } from "../../cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";

function groupById<T>(items: T[], keyFn: (item: T) => number): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}

export class QuestionRepository implements IQuestionRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  private async _linkedQuizIds(questionId: number): Promise<number[]> {
    const rows = await this.db
      .select({ quizId: quizQuestions.quiz_id })
      .from(quizQuestions)
      .where(eq(quizQuestions.question_id, questionId));
    return [...new Set(rows.map((r) => r.quizId))];
  }

  private async _hasStartedAttempts(questionId: number): Promise<boolean> {
    const rows = await this.db
      .select({ id: quizAttempts.id })
      .from(quizQuestions)
      .innerJoin(quizAttempts, eq(quizAttempts.quiz_id, quizQuestions.quiz_id))
      .where(eq(quizQuestions.question_id, questionId))
      .limit(1);
    return rows.length > 0;
  }

  private async _invalidateQuizCaches(quizIds: number[]): Promise<void> {
    if (quizIds.length === 0) return;
    await Promise.all(quizIds.flatMap((quizId) => [
      invalidate(cacheKey("quiz", quizId, "detail")),
      invalidate(cacheKey("quiz", quizId, "questions")),
    ]));
  }

  async addQuestion(bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    try {
      const [{ maxPos }] = await this.db
        .select({ maxPos: count(questions.id) })
        .from(questions)
        .where(eq(questions.bank_id, bankId));

      const [qRow] = await this.db
        .insert(questions)
        .values({
          bank_id:     bankId,
          text:        dto.text,
          type:        dto.type,
          points:      dto.points,
          explanation: dto.explanation ?? null,
          position:    maxPos,
        })
        .returning();

      const optRows = dto.options.length > 0
        ? await this.db
            .insert(questionOptions)
            .values(dto.options.map((o, i) => ({
              question_id: qRow.id,
              text:        o.text,
              is_correct:  o.is_correct,
              position:    i,
            })))
            .returning()
        : [];

      return Ok(mapQuestionDetailDto(qRow, optRows));
    } catch (err) {
      this.logger.error("[QuestionRepository.addQuestion]", err);
      return Err("Greška pri dodavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addQuestionsBulk(bankId: number, inputQuestions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>> {
    if (inputQuestions.length === 0) return Ok([]);
    try {
      const createdQuestions = await this.db.transaction(async (tx) => {
        const [{ maxPos }] = await tx
          .select({ maxPos: count(questions.id) })
          .from(questions)
          .where(eq(questions.bank_id, bankId));

        const insertedQuestions = await tx
          .insert(questions)
          .values(
            inputQuestions.map((dto, index) => ({
              bank_id: bankId,
              text: dto.text,
              type: dto.type,
              points: dto.points,
              explanation: dto.explanation ?? null,
              position: maxPos + index,
            }))
          )
          .returning();

        const optionInserts = insertedQuestions.flatMap((questionRow, questionIndex) =>
          inputQuestions[questionIndex].options.map((option, optionIndex) => ({
            question_id: questionRow.id,
            text: option.text,
            is_correct: option.is_correct,
            position: optionIndex,
          }))
        );

        const insertedOptions = optionInserts.length > 0
          ? await tx.insert(questionOptions).values(optionInserts).returning()
          : [];

        const optsByQuestion = groupById(insertedOptions, o => o.question_id);

        return insertedQuestions.map((questionRow) =>
          mapQuestionDetailDto(questionRow, optsByQuestion.get(questionRow.id) ?? [])
        );
      });

      return Ok(createdQuestions);
    } catch (err) {
      this.logger.error("[QuestionRepository.addQuestionsBulk]", err);
      return Err("Greška pri grupnom dodavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateQuestion(questionId: number, bankId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    try {
      if (await this._hasStartedAttempts(questionId)) {
        return Err("Pitanje je zaključano jer postoje započeti pokušaji kviza", StatusByCode[ErrorCode.VALIDATION]);
      }
      const linkedQuizIds = await this._linkedQuizIds(questionId);

      const values: Partial<typeof questions.$inferInsert> = {};
      if (dto.text        !== undefined) values.text        = dto.text;
      if (dto.type        !== undefined) values.type        = dto.type;
      if (dto.points      !== undefined) values.points      = dto.points;
      if (dto.explanation !== undefined) values.explanation = dto.explanation ?? null;

      const [qRow] = await this.db
        .update(questions)
        .set(values)
        .where(and(eq(questions.id, questionId), eq(questions.bank_id, bankId)))
        .returning();

      if (!qRow) return Err("Pitanje nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);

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

      this._invalidateQuizCaches(linkedQuizIds).catch(() => {});
      return Ok(mapQuestionDetailDto(qRow, optRows));
    } catch (err) {
      this.logger.error("[QuestionRepository.updateQuestion]", err);
      return Err("Greška pri ažuriranju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteQuestion(questionId: number, bankId: number): Promise<Result<boolean>> {
    try {
      if (await this._hasStartedAttempts(questionId)) {
        return Err("Pitanje je zaključano jer postoje započeti pokušaji kviza", StatusByCode[ErrorCode.VALIDATION]);
      }
      const linkedQuizIds = await this._linkedQuizIds(questionId);
      const result = await this.db
        .delete(questions)
        .where(and(eq(questions.id, questionId), eq(questions.bank_id, bankId)));
      this._invalidateQuizCaches(linkedQuizIds).catch(() => {});
      return Ok((result.rowCount ?? 0) > 0);
    } catch (err) {
      this.logger.error("[QuestionRepository.deleteQuestion]", err);
      return Err("Greška pri brisanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async drawRandom(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>> {
    try {
      const drawn = await this.db
        .select({ id: questions.id, text: questions.text, type: questions.type, points: questions.points })
        .from(questions)
        .where(eq(questions.bank_id, bankId))
        .orderBy(sql`RANDOM()`)
        .limit(count);

      if (drawn.length === 0) return Ok([]);

      const questionIds = drawn.map((question) => question.id);
      const tagRows = await this.db
        .select({
          questionId: questionTagAssignments.question_id,
          id: questionTags.id,
          name: questionTags.name,
          color: questionTags.color,
        })
        .from(questionTagAssignments)
        .innerJoin(questionTags, eq(questionTagAssignments.tag_id, questionTags.id))
        .where(inArray(questionTagAssignments.question_id, questionIds))
        .orderBy(asc(questionTags.name));

      const tagsByQuestion = new Map<number, Array<{ id: number; name: string; color: string }>>();
      for (const row of tagRows) {
        const existing = tagsByQuestion.get(row.questionId) ?? [];
        existing.push({ id: row.id, name: row.name, color: row.color });
        tagsByQuestion.set(row.questionId, existing);
      }

      return Ok(drawn.map(q => ({
        id:     q.id,
        text:   q.text,
        type:   q.type as "single" | "multiple" | "truefalse",
        points: q.points,
        tags:   tagsByQuestion.get(q.id) ?? [],
      })));
    } catch (err) {
      this.logger.error("[QuestionRepository.drawRandom]", err);
      return Err("Greška pri izvlačenju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findQuestionsPaged(bankId: number, query: PageQuery & { search?: string }): Promise<Result<PageResult<QuestionDetailDto>>> {
    try {
      const searchFilter = query.search
        ? ilike(questions.text, `%${query.search}%`)
        : undefined;
      const where = searchFilter
        ? and(eq(questions.bank_id, bankId), searchFilter)
        : eq(questions.bank_id, bankId);

      const [[{ total }], questionRows] = await Promise.all([
        this.db.select({ total: count(questions.id) }).from(questions).where(where),
        this.db.select().from(questions).where(where)
          .orderBy(asc(questions.position))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ]);

      const questionIds = questionRows.map(q => q.id);
      const optsByQ = await loadOptionsByQuestion(this.db, questionIds);
      const tagRows = questionIds.length > 0
        ? await this.db
            .select({
              questionId: questionTagAssignments.question_id,
              id: questionTags.id,
              name: questionTags.name,
              color: questionTags.color,
            })
            .from(questionTagAssignments)
            .innerJoin(questionTags, eq(questionTagAssignments.tag_id, questionTags.id))
            .where(inArray(questionTagAssignments.question_id, questionIds))
            .orderBy(asc(questionTags.name))
        : [];
      const tagsByQuestion = new Map<number, Array<{ id: number; name: string; color: string }>>();
      for (const row of tagRows) {
        const existing = tagsByQuestion.get(row.questionId) ?? [];
        existing.push({ id: row.id, name: row.name, color: row.color });
        tagsByQuestion.set(row.questionId, existing);
      }

      const totalNum = Number(total);
      return Ok({
        data: questionRows.map((q) => ({
          ...mapQuestionDetailDto(q, optsByQ.get(q.id) ?? []),
          tags: tagsByQuestion.get(q.id) ?? [],
        })),
        total: totalNum,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(totalNum / query.limit),
      });
    } catch (err) {
      this.logger.error("[QuestionRepository.findQuestionsPaged]", err);
      return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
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
      return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
