import { eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { questionBanks, questionBankSubjects } from "../../db/schema";
import type { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  ImportBankDto,
  ImportBankResultDto,
  BankDeleteSummaryDto,
  BankAttemptExportRowDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToBank } from "./questionBankRepositoryShared";
import {
  loadBankDetail,
  loadBankSummariesBySubject,
  loadPagedBankSummariesBySubject,
} from "./questionBankReadHelpers";
import {
  assistantOwnsBank,
  deleteBankGraph,
  hasRecentActiveAttemptsForBank,
  importQuestionBankGraph,
  loadAttemptsExport,
  loadDeleteSummary,
} from "./questionBankMutationHelpers";

export class QuestionBankRepository implements IQuestionBankReadRepository, IQuestionBankWriteRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async findBySubject(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>> {
    try {
      return Ok(await loadBankSummariesBySubject(this.db, subjectId));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findBySubject]", err);
      return Err("Greška pri učitavanju banki pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuestionBankSummaryDto>>> {
    try {
      return Ok(await loadPagedBankSummariesBySubject(this.db, subjectId, query));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findBySubjectPaged]", err);
      return Err("Greška pri učitavanju banki pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<QuestionBankDetailDto | null>> {
    try {
      return Ok(await loadBankDetail(this.db, id));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.findById]", err);
      return Err("Greška pri učitavanju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // Access = the assistant is assigned to the bank's subject (owner or co-assistant),
  // OR assigned to any subject the bank is linked to via question_bank_subjects. Linked
  // subjects grant full access (edit questions, rename, etc.) same as the owner subject —
  // only bank deletion stays restricted to the true creator (see assistantOwnsBank).
  // Co-assistants must work on shared banks just like the subject owner; only private
  // resources (todos) stay per-assistant. The bank's own assistant_id (creator) is always
  // covered because the creator is assigned to the subject.
  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db.execute(sql`
        SELECT 1 FROM question_banks qb
        WHERE qb.id = ${id}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = qb.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = qb.subject_id AND sa.assistant_id = ${assistantId})
            OR EXISTS (
              SELECT 1 FROM question_bank_subjects qbs
              JOIN subjects s2 ON s2.id = qbs.subject_id
              WHERE qbs.bank_id = qb.id AND s2.assistant_id = ${assistantId}
            )
            OR EXISTS (
              SELECT 1 FROM question_bank_subjects qbs
              JOIN subject_assistants sa2 ON sa2.subject_id = qbs.subject_id
              WHERE qbs.bank_id = qb.id AND sa2.assistant_id = ${assistantId}
            )
          )
        LIMIT 1
      `);
      return Ok(rows.rows.length > 0);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.isOwner]", err);
      return ErrCode(MessageCode.ACCESS_CHECK_FAILED);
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

      if (!row) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
      return Ok(rowToBank(row));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.update]", err);
      return Err("Greška pri ažuriranju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      if (!await assistantOwnsBank(this.db, id, assistantId)) return Ok(false);
      if (await hasRecentActiveAttemptsForBank(this.db, id)) {
        return ErrCode(MessageCode.QUESTION_BANK_LOCKED);
      }

      await deleteBankGraph(this.db, id);
      return Ok(true);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.delete]", err);
      return Err("Greška pri brisanju banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async importBank(dto: ImportBankDto): Promise<Result<ImportBankResultDto>> {
    try {
      return Ok(await importQuestionBankGraph(this.db, dto));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.importBank]", err);
      return Err("Greška pri uvozu banke pitanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getDeleteSummary(bankId: number): Promise<Result<BankDeleteSummaryDto>> {
    try {
      return Ok(await loadDeleteSummary(this.db, bankId));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.getDeleteSummary]", err);
      return Err("Greška pri provjeri pokušaja kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getAttemptsExport(bankId: number): Promise<Result<BankAttemptExportRowDto[]>> {
    try {
      return Ok(await loadAttemptsExport(this.db, bankId));
    } catch (err) {
      this.logger.error("[QuestionBankRepository.getAttemptsExport]", err);
      return Err("Greška pri izvozu pokušaja kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async linkSubject(bankId: number, subjectId: number, linkedByAssistantId: number): Promise<Result<void>> {
    try {
      const bankRows = await this.db
        .select({ subjectId: questionBanks.subject_id })
        .from(questionBanks)
        .where(eq(questionBanks.id, bankId))
        .limit(1);
      if (!bankRows[0]) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND);
      if (bankRows[0].subjectId === subjectId) return ErrCode(MessageCode.QUESTION_BANK_LINK_SAME_SUBJECT);

      const existing = await this.db
        .select({ id: questionBankSubjects.id })
        .from(questionBankSubjects)
        .where(and(eq(questionBankSubjects.bank_id, bankId), eq(questionBankSubjects.subject_id, subjectId)))
        .limit(1);
      if (existing.length > 0) return ErrCode(MessageCode.QUESTION_BANK_ALREADY_LINKED);

      await this.db.insert(questionBankSubjects).values({
        bank_id: bankId,
        subject_id: subjectId,
        linked_by_assistant_id: linkedByAssistantId,
      });
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.linkSubject]", err);
      return Err("Greška pri povezivanju banke", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async unlinkSubject(bankId: number, subjectId: number): Promise<Result<void>> {
    try {
      const deleted = await this.db
        .delete(questionBankSubjects)
        .where(and(eq(questionBankSubjects.bank_id, bankId), eq(questionBankSubjects.subject_id, subjectId)))
        .returning({ id: questionBankSubjects.id });
      if (deleted.length === 0) return ErrCode(MessageCode.QUESTION_BANK_LINK_NOT_FOUND);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuestionBankRepository.unlinkSubject]", err);
      return Err("Greška pri uklanjanju veze banke", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
