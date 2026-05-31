import { eq, and, asc, count, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questionBanks, questions, questionOptions, questionTags, questionTagAssignments, quizQuestions, quizzes, quizAttempts } from "../../db/schema";
import { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  ImportBankDto,
  ImportBankResultDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { mapQuestionDetailDto, loadOptionsByQuestion } from "./questionRowMapper";

function rowToBank(row: typeof questionBanks.$inferSelect): QuestionBank {
  return Object.assign(new QuestionBank(), row);
}

export class QuestionBankRepository implements IQuestionBankReadRepository, IQuestionBankWriteRepository {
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
      const optsByQuestion = await loadOptionsByQuestion(this.db, questionIds);

      const builtQuestions = questionRows.map(q =>
        mapQuestionDetailDto(q, optsByQuestion.get(q.id) ?? [])
      );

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

      const startedAttempts = await this.db
        .select({ id: quizAttempts.id })
        .from(quizQuestions)
        .innerJoin(quizAttempts, eq(quizAttempts.quiz_id, quizQuestions.quiz_id))
        .where(inArray(
          quizQuestions.question_id,
          this.db.select({ id: questions.id }).from(questions).where(eq(questions.bank_id, id)),
        ))
        .limit(1);
      if (startedAttempts.length > 0) {
        return Err("Banka pitanja je zaključana jer postoje započeti pokušaji kviza", StatusByCode[ErrorCode.VALIDATION]);
      }

      await this.db.transaction(async (tx) => {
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

  async importBank(dto: ImportBankDto): Promise<Result<ImportBankResultDto>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        const [bankRow] = await tx
          .insert(questionBanks)
          .values({ name: dto.name, subject_id: dto.subjectId, assistant_id: dto.assistantId })
          .returning();

        const [{ startPos }] = await tx
          .select({ startPos: count(questions.id) })
          .from(questions)
          .where(eq(questions.bank_id, bankRow.id));

        const insertedQuestions = await tx
          .insert(questions)
          .values(dto.questions.map((q, i) => ({
            bank_id:     bankRow.id,
            text:        q.text,
            type:        q.type,
            points:      q.points,
            explanation: q.explanation ?? null,
            position:    startPos + i,
          })))
          .returning();

        const optionInserts = insertedQuestions.flatMap((qRow, qi) =>
          dto.questions[qi].options.map((o, oi) => ({
            question_id: qRow.id,
            text:        o.text,
            is_correct:  o.is_correct,
            position:    oi,
          }))
        );
        if (optionInserts.length > 0) {
          await tx.insert(questionOptions).values(optionInserts);
        }

        // Collect unique tags
        const uniqueTags = new Map<string, { name: string; color: string }>();
        for (const q of dto.questions) {
          for (const tag of q.tags ?? []) {
            const key = tag.name.trim().toLowerCase();
            if (key && !uniqueTags.has(key)) uniqueTags.set(key, { name: tag.name.trim(), color: tag.color });
          }
        }

        const tagIdByKey = new Map<string, number>();
        if (uniqueTags.size > 0) {
          const insertedTags = await tx
            .insert(questionTags)
            .values([...uniqueTags.entries()].map(([, t]) => ({ bank_id: bankRow.id, name: t.name, color: t.color })))
            .returning();
          insertedTags.forEach((t) => tagIdByKey.set(t.name.trim().toLowerCase(), t.id));
        }

        const assignments = insertedQuestions.flatMap((qRow, qi) =>
          (dto.questions[qi].tags ?? [])
            .map((tag) => tagIdByKey.get(tag.name.trim().toLowerCase()))
            .filter((tagId): tagId is number => tagId !== undefined)
            .map((tag_id) => ({ question_id: qRow.id, tag_id }))
        );
        if (assignments.length > 0) {
          await tx.insert(questionTagAssignments).values(assignments);
        }

        return { id: bankRow.id, name: bankRow.name, questionCount: insertedQuestions.length };
      });

      return Ok(result);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.importBank]", err);
      return Err("Greška pri uvozu banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
