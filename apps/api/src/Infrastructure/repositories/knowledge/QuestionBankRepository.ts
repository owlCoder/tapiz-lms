import { eq, and, asc, count, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questionBanks, questions, questionOptions } from "../../db/schema";
import { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuestionBankRepository } from "../../../Domain/repositories/knowledge/IQuestionBankRepository";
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

function rowToBank(row: typeof questionBanks.$inferSelect): QuestionBank {
  return Object.assign(new QuestionBank(), row);
}

export class QuestionBankRepository implements IQuestionBankRepository {
  constructor(private readonly db: Db) {}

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
    } catch {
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
            .orderBy(asc(questionOptions.position))
        : [];

      const optsByQuestion = new Map<number, typeof allOptions>();
      for (const opt of allOptions) {
        if (!questionIds.includes(opt.question_id)) continue;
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

      const [{ questionCount }] = await this.db
        .select({ questionCount: count(questions.id) })
        .from(questions)
        .where(eq(questions.bank_id, id));

      return Ok({
        id:            bank.id,
        name:          bank.name,
        subject_id:    bank.subject_id,
        assistant_id:  bank.assistant_id,
        questionCount,
        createdAt:     bank.createdAt,
        updatedAt:     bank.updatedAt,
        questions:     builtQuestions,
      });
    } catch {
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
    } catch {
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
    } catch {
      return Err("Greška pri ažuriranju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(questionBanks)
        .where(and(eq(questionBanks.id, id), eq(questionBanks.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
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
    } catch {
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
    } catch {
      return Err("Greška pri dodavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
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
    } catch {
      return Err("Greška pri ažuriranju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteQuestion(questionId: number, bankId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(questions)
        .where(and(eq(questions.id, questionId), eq(questions.bank_id, bankId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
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

      return Ok(drawn.map(q => ({
        id:     q.id,
        text:   q.text,
        type:   q.type as "single" | "multiple" | "truefalse",
        points: q.points,
      })));
    } catch {
      return Err("Greška pri izvlačenju pitanja", StatusByCode[ErrorCode.INTERNAL]);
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
    } catch {
      return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
