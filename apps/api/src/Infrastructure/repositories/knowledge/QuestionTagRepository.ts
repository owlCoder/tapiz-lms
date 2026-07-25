import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questionTags, questionTagAssignments, questions } from "../../db/schema";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import type { IQuestionTagRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionTagRepository";
import type { QuestionTag } from "../../../Domain/models/QuestionTag";
import type { ILogger } from "../../../Domain/ports/ILogger";
function toTag(row: typeof questionTags.$inferSelect): QuestionTag {
  return Object.assign(Object.create(null), { id: row.id, bank_id: row.bank_id, name: row.name, color: row.color });
}

export class QuestionTagRepository implements IQuestionTagRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async listByBank(bankId: number): Promise<Result<QuestionTag[]>> {
    try {
      const rows = await this.db.select().from(questionTags).where(eq(questionTags.bank_id, bankId));
      return Ok(rows.map(toTag));
    } catch (err) {
      this.logger.error("[QuestionTagRepository.listByBank]", err);
      return Err("Greška pri učitavanju tagova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBankIdByTag(tagId: number): Promise<Result<number | null>> {
    try {
      const [row] = await this.db
        .select({ bankId: questionTags.bank_id })
        .from(questionTags)
        .where(eq(questionTags.id, tagId))
        .limit(1);
      return Ok(row?.bankId ?? null);
    } catch (err) {
      this.logger.error("[QuestionTagRepository.findBankIdByTag]", err);
      return Err("Greška pri učitavanju taga", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBankIdsByQuestions(questionIds: number[]): Promise<Result<Map<number, number>>> {
    if (questionIds.length === 0) return Ok(new Map());
    try {
      const rows = await this.db
        .select({ id: questions.id, bankId: questions.bank_id })
        .from(questions)
        .where(inArray(questions.id, questionIds));
      return Ok(new Map(rows.map((row) => [row.id, row.bankId])));
    } catch (err) {
      this.logger.error("[QuestionTagRepository.findBankIdsByQuestions]", err);
      return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(bankId: number, name: string, color: string): Promise<Result<QuestionTag>> {
    try {
      const [row] = await this.db.insert(questionTags).values({ bank_id: bankId, name, color }).returning();
      return Ok(toTag(row));
    } catch (err) {
      this.logger.error("[QuestionTagRepository.create]", err);
      return ErrCode(MessageCode.TAG_ALREADY_EXISTS);
    }
  }

  async update(tagId: number, name: string, color: string): Promise<Result<QuestionTag>> {
    try {
      const [row] = await this.db
        .update(questionTags)
        .set({ name, color })
        .where(eq(questionTags.id, tagId))
        .returning();
      if (!row) return ErrCode(MessageCode.TAG_NOT_FOUND);
      return Ok(toTag(row));
    } catch (err) {
      this.logger.error("[QuestionTagRepository.update]", err);
      return ErrCode(MessageCode.TAG_ALREADY_EXISTS);
    }
  }

  async delete(tagId: number): Promise<Result<void>> {
    try {
      await this.db.delete(questionTags).where(eq(questionTags.id, tagId));
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuestionTagRepository.delete]", err);
      return Err("Greška pri brisanju taga", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setBulkQuestionTags(assignments: Array<{ questionId: number; tagIds: number[] }>): Promise<Result<void>> {
    if (assignments.length === 0) return Ok(undefined);
    try {
      const questionIds = assignments.map(a => a.questionId);
      const allValues = assignments.flatMap(a => a.tagIds.map(tag_id => ({ question_id: a.questionId, tag_id })));
      await this.db.transaction(async (tx) => {
        await tx.delete(questionTagAssignments).where(inArray(questionTagAssignments.question_id, questionIds));
        if (allValues.length > 0) {
          await tx.insert(questionTagAssignments).values(allValues);
        }
      });
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuestionTagRepository.setBulkQuestionTags]", err);
      return Err("Greška pri postavljanju tagova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setTagsForQuestion(questionId: number, tagIds: number[]): Promise<Result<void>> {
    try {
      await this.db.delete(questionTagAssignments).where(eq(questionTagAssignments.question_id, questionId));
      if (tagIds.length > 0) {
        await this.db.insert(questionTagAssignments).values(tagIds.map(tag_id => ({ question_id: questionId, tag_id })));
      }
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuestionTagRepository.setTagsForQuestion]", err);
      return Err("Greška pri postavljanju tagova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getTagsForQuestion(questionId: number): Promise<Result<QuestionTag[]>> {
    try {
      const rows = await this.db
        .select({ id: questionTags.id, bank_id: questionTags.bank_id, name: questionTags.name, color: questionTags.color })
        .from(questionTagAssignments)
        .innerJoin(questionTags, eq(questionTagAssignments.tag_id, questionTags.id))
        .where(eq(questionTagAssignments.question_id, questionId));
      return Ok(rows.map(r => Object.assign(Object.create(null), r) as QuestionTag));
    } catch (err) {
      this.logger.error("[QuestionTagRepository.getTagsForQuestion]", err);
      return Err("Greška pri učitavanju tagova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getTagsForQuestions(questionIds: number[]): Promise<Result<Map<number, QuestionTag[]>>> {
    if (questionIds.length === 0) return Ok(new Map());
    try {
      const rows = await this.db
        .select({
          question_id: questionTagAssignments.question_id,
          id: questionTags.id,
          bank_id: questionTags.bank_id,
          name: questionTags.name,
          color: questionTags.color,
        })
        .from(questionTagAssignments)
        .innerJoin(questionTags, eq(questionTagAssignments.tag_id, questionTags.id))
        .where(inArray(questionTagAssignments.question_id, questionIds));

      const grouped = new Map<number, QuestionTag[]>();
      for (const row of rows) {
        const list = grouped.get(row.question_id) ?? [];
        list.push(Object.assign(Object.create(null), {
          id: row.id,
          bank_id: row.bank_id,
          name: row.name,
          color: row.color,
        }) as QuestionTag);
        grouped.set(row.question_id, list);
      }
      return Ok(grouped);
    } catch (err) {
      this.logger.error("[QuestionTagRepository.getTagsForQuestions]", err);
      return Err("Greška pri učitavanju tagova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async drawRandomByTag(
    tagId: number,
    count: number,
    excludeQuestionIds: number[] = [],
  ): Promise<Result<number[]>> {
    try {
      const whereClause = excludeQuestionIds.length > 0
        ? and(
            eq(questionTagAssignments.tag_id, tagId),
            notInArray(questions.id, excludeQuestionIds),
          )
        : eq(questionTagAssignments.tag_id, tagId);
      const rows = await this.db
        .select({ id: questions.id })
        .from(questionTagAssignments)
        .innerJoin(questions, eq(questionTagAssignments.question_id, questions.id))
        .where(whereClause)
        .orderBy(sql`RANDOM()`)
        .limit(count);
      return Ok(rows.map(r => r.id));
    } catch (err) {
      this.logger.error("[QuestionTagRepository.drawRandomByTag]", err);
      return Err("Greška pri izvlačenju pitanja po tagu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

