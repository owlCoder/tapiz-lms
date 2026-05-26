import { eq, and, asc, count, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questionBanks, questions, questionOptions, questionTagAssignments, questionTags, quizQuestions, quizzes } from "../../db/schema";
import { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuestionBankRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankRepository";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";

function rowToBank(row: typeof questionBanks.$inferSelect): QuestionBank {
  return Object.assign(new QuestionBank(), row);
}

export class QuestionBankRepository implements IQuestionBankRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async findBySubject(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>> {
    try {
      const rows = await this.db
        .select({
          id:            questionBanks.id,
          name:          questionBanks.name,
          subject_id:    questionBanks.subject_id,
          assistant_id:  questionBanks.assistant_id,
          questionCount: count(questions.id),
          createdAt:     questionBanks.createdAt,
          updatedAt:     questionBanks.updatedAt,
        })
        .from(questionBanks)
        .leftJoin(questions, eq(questions.bank_id, questionBanks.id))
        .where(eq(questionBanks.subject_id, subjectId))
        .groupBy(questionBanks.id)
        .orderBy(asc(questionBanks.createdAt));

      return Ok(rows);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findBySubject]", err);
      return Err("Greška pri učitavanju banki pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuestionBankSummaryDto>>> {
    try {
      const [{ total }] = await this.db
        .select({ total: sql<number>`count(distinct ${questionBanks.id})` })
        .from(questionBanks)
        .where(eq(questionBanks.subject_id, subjectId));

      const rows = await this.db
        .select({
          id:            questionBanks.id,
          name:          questionBanks.name,
          subject_id:    questionBanks.subject_id,
          assistant_id:  questionBanks.assistant_id,
          questionCount: count(questions.id),
          createdAt:     questionBanks.createdAt,
          updatedAt:     questionBanks.updatedAt,
        })
        .from(questionBanks)
        .leftJoin(questions, eq(questions.bank_id, questionBanks.id))
        .where(eq(questionBanks.subject_id, subjectId))
        .groupBy(questionBanks.id)
        .orderBy(asc(questionBanks.createdAt))
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);

      const totalNum = Number(total);
      return Ok({
        data: rows,
        total: totalNum,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(totalNum / query.limit),
      });
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findBySubjectPaged]", err);
      return Err("Greška pri učitavanju banki pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<QuestionBankDetailDto | null>> {
    try {
      const bankRows = await this.db
        .select()
        .from(questionBanks)
        .where(eq(questionBanks.id, id))
        .limit(1);

      if (!bankRows[0]) return Ok(null);
      const bank = bankRows[0];

      const questionRows = await this.db
        .select()
        .from(questions)
        .where(eq(questions.bank_id, id))
        .orderBy(asc(questions.position));

      const questionIds = questionRows.map(q => q.id);

      const allOptions = questionIds.length > 0
        ? await this.db
            .select()
            .from(questionOptions)
            .where(inArray(questionOptions.question_id, questionIds))
            .orderBy(asc(questionOptions.position))
        : [];

      const optsByQuestion = new Map<number, typeof allOptions>();
      for (const opt of allOptions) {
        const list = optsByQuestion.get(opt.question_id) ?? [];
        list.push(opt);
        optsByQuestion.set(opt.question_id, list);
      }

      const builtQuestions: QuestionDetailDto[] = questionRows.map(q => ({
        id:          q.id,
        text:        q.text,
        type:        q.type as "single" | "multiple" | "truefalse",
        points:      q.points,
        explanation: q.explanation,
        position:    q.position,
        options:     (optsByQuestion.get(q.id) ?? []).map(o => ({
          id:         o.id,
          text:       o.text,
          is_correct: o.is_correct,
          position:   o.position,
        })),
      }));

      return Ok({
        id:            bank.id,
        name:          bank.name,
        subject_id:    bank.subject_id,
        assistant_id:  bank.assistant_id,
        questionCount: questionRows.length,
        createdAt:     bank.createdAt,
        updatedAt:     bank.updatedAt,
        questions:     builtQuestions,
      });
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findById]", err);
      return Err("Greška pri učitavanju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>> {
    try {
      const [row] = await this.db
        .insert(questionBanks)
        .values({ name: dto.name, subject_id: subjectId, assistant_id: assistantId })
        .returning();
      return Ok(rowToBank(row));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.create]", err);
      return Err("Greška pri kreiranju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>> {
    try {
      const values: Partial<typeof questionBanks.$inferInsert> = { updatedAt: new Date() };
      if (dto.name !== undefined) values.name = dto.name;

      const [row] = await this.db
        .update(questionBanks)
        .set(values)
        .where(and(eq(questionBanks.id, id), eq(questionBanks.assistant_id, assistantId)))
        .returning();

      if (!row) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
      return Ok(rowToBank(row));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.update]", err);
      return Err("Greška pri ažuriranju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const bankRows = await this.db
        .select({ id: questionBanks.id })
        .from(questionBanks)
        .where(and(eq(questionBanks.id, id), eq(questionBanks.assistant_id, assistantId)))
        .limit(1);
      if (bankRows.length === 0) return Ok(false);

      await this.db.transaction(async (tx) => {
        // single subquery: DELETE quizzes WHERE id IN (SELECT quiz_id FROM quiz_questions WHERE question_id IN (SELECT id FROM questions WHERE bank_id = ?))
        await tx.delete(quizzes).where(
          inArray(
            quizzes.id,
            tx.select({ quiz_id: quizQuestions.quiz_id })
              .from(quizQuestions)
              .where(
                inArray(
                  quizQuestions.question_id,
                  tx.select({ id: questions.id }).from(questions).where(eq(questions.bank_id, id)),
                )
              ),
          )
        );
        await tx.delete(questionBanks).where(eq(questionBanks.id, id));
      });

      return Ok(true);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.delete]", err);
      return Err("Greška pri brisanju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ id: questionBanks.id })
        .from(questionBanks)
        .where(and(eq(questionBanks.id, id), eq(questionBanks.assistant_id, assistantId)))
        .limit(1);
      return Ok(rows.length > 0);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.isOwner]", err);
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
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

      return Ok({
        id:          qRow.id,
        text:        qRow.text,
        type:        qRow.type as "single" | "multiple" | "truefalse",
        points:      qRow.points,
        explanation: qRow.explanation,
        position:    qRow.position,
        options:     optRows.map(o => ({ id: o.id, text: o.text, is_correct: o.is_correct, position: o.position })),
      });
    } catch (err) {
      this.logger.error("[QuestionBankRepository.addQuestion]", err);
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

        const optionsByQuestion = new Map<number, typeof insertedOptions>();
        for (const optionRow of insertedOptions) {
          const currentRows = optionsByQuestion.get(optionRow.question_id) ?? [];
          currentRows.push(optionRow);
          optionsByQuestion.set(optionRow.question_id, currentRows);
        }

        return insertedQuestions.map((questionRow) => ({
          id: questionRow.id,
          text: questionRow.text,
          type: questionRow.type as "single" | "multiple" | "truefalse",
          points: questionRow.points,
          explanation: questionRow.explanation,
          position: questionRow.position,
          options: (optionsByQuestion.get(questionRow.id) ?? []).map((optionRow) => ({
            id: optionRow.id,
            text: optionRow.text,
            is_correct: optionRow.is_correct,
            position: optionRow.position,
          })),
        }));
      });

      return Ok(createdQuestions);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.addQuestionsBulk]", err);
      return Err("Greška pri grupnom dodavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateQuestion(questionId: number, bankId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    try {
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

      return Ok({
        id:          qRow.id,
        text:        qRow.text,
        type:        qRow.type as "single" | "multiple" | "truefalse",
        points:      qRow.points,
        explanation: qRow.explanation,
        position:    qRow.position,
        options:     optRows.map(o => ({ id: o.id, text: o.text, is_correct: o.is_correct, position: o.position })),
      });
    } catch (err) {
      this.logger.error("[QuestionBankRepository.updateQuestion]", err);
      return Err("Greška pri ažuriranju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteQuestion(questionId: number, bankId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(questions)
        .where(and(eq(questions.id, questionId), eq(questions.bank_id, bankId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.deleteQuestion]", err);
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
      this.logger.error("[QuestionBankRepository.drawRandom]", err);
      return Err("Greška pri izvlačenju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findQuestionsPaged(bankId: number, query: PageQuery): Promise<Result<PageResult<QuestionDetailDto>>> {
    try {
      const [{ total }] = await this.db
        .select({ total: count(questions.id) })
        .from(questions)
        .where(eq(questions.bank_id, bankId));

      const questionRows = await this.db
        .select()
        .from(questions)
        .where(eq(questions.bank_id, bankId))
        .orderBy(asc(questions.position))
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);

      const questionIds = questionRows.map(q => q.id);
      const allOptions = questionIds.length > 0
        ? await this.db
            .select()
            .from(questionOptions)
            .where(inArray(questionOptions.question_id, questionIds))
            .orderBy(asc(questionOptions.position))
        : [];

      const optsByQ = new Map<number, typeof allOptions>();
      for (const o of allOptions) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      const totalNum = Number(total);
      return Ok({
        data: questionRows.map(q => ({
          id:          q.id,
          text:        q.text,
          type:        q.type as "single" | "multiple" | "truefalse",
          points:      q.points,
          explanation: q.explanation,
          position:    q.position,
          options:     (optsByQ.get(q.id) ?? []).map(o => ({ id: o.id, text: o.text, is_correct: o.is_correct, position: o.position })),
        })),
        total: totalNum,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(totalNum / query.limit),
      });
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findQuestionsPaged]", err);
      return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findQuestionsByIds(ids: number[]): Promise<Result<QuestionDetailDto[]>> {
    if (ids.length === 0) return Ok([]);
    try {
      const [filtered, allOpts] = await Promise.all([
        this.db.select().from(questions)
          .where(inArray(questions.id, ids))
          .orderBy(asc(questions.position)),
        this.db.select().from(questionOptions)
          .where(inArray(questionOptions.question_id, ids))
          .orderBy(asc(questionOptions.position)),
      ]);

      const optsByQ = new Map<number, typeof allOpts>();
      for (const o of allOpts) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      return Ok(filtered.map(q => ({
        id:          q.id,
        text:        q.text,
        type:        q.type as "single" | "multiple" | "truefalse",
        points:      q.points,
        explanation: q.explanation,
        position:    q.position,
        options:     (optsByQ.get(q.id) ?? []).map(o => ({ id: o.id, text: o.text, is_correct: o.is_correct, position: o.position })),
      })));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findQuestionsByIds]", err);
      return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}



