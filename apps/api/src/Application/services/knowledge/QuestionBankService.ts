import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { QuestionBank } from "../../../Domain/models/knowledge/QuestionBank";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type {
  QuestionBankSummaryDto, QuestionBankDetailDto, QuestionDetailDto, QuestionDrawDto,
  CreateQuestionBankDto, UpdateQuestionBankDto, CreateQuestionDto, UpdateQuestionDto,
  ImportBankDto, ImportBankResultDto, BankDeleteSummaryDto, BankAttemptExportRowDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { IQuestionBankService } from "../../../Domain/services/knowledge/IQuestionBankService";

export class QuestionBankService implements IQuestionBankService {
  constructor(
    private readonly bankReadRepo: IQuestionBankReadRepository,
    private readonly bankWriteRepo: IQuestionBankWriteRepository,
    private readonly questionRepo: IQuestionRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  /**
   * These reads expose question text and correct answers, so they are gated exactly like the
   * mutations below. Without this, any assistant could enumerate bank ids and exfiltrate another
   * faculty's entire exam pool before the exam.
   */
  private async assertOwnsBank(bankId: number, assistantId: number): Promise<Result<void>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }

  private async assertSubjectAccess(subjectId: number, assistantId: number): Promise<Result<void>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return Ok(undefined);
  }

  async getBanks(subjectId: number, assistantId: number): Promise<Result<QuestionBankSummaryDto[]>> {
    const access = await this.assertSubjectAccess(subjectId, assistantId);
    if (!access.ok) return access;
    return this.bankReadRepo.findBySubject(subjectId);
  }

  async getBanksPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<QuestionBankSummaryDto>>> {
    const access = await this.assertSubjectAccess(subjectId, assistantId);
    if (!access.ok) return access;
    return this.bankReadRepo.findBySubjectPaged(subjectId, query);
  }

  async getQuestionsPaged(bankId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<QuestionDetailDto>>> {
    const owned = await this.assertOwnsBank(bankId, assistantId);
    if (!owned.ok) return owned;
    return this.questionRepo.findQuestionsPaged(bankId, query);
  }

  async getBankDetail(bankId: number, assistantId: number): Promise<Result<QuestionBankDetailDto>> {
    const owned = await this.assertOwnsBank(bankId, assistantId);
    if (!owned.ok) return owned;
    const result = await this.bankReadRepo.findById(bankId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND);
    return Ok(result.value);
  }

  async createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>> {
    return this.bankWriteRepo.create(assistantId, subjectId, { name: dto.name.trim() });
  }

  async updateBank(assistantId: number, bankId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.bankWriteRepo.update(bankId, assistantId, dto);
  }

  async deleteBank(assistantId: number, bankId: number): Promise<Result<void>> {
    const result = await this.bankWriteRepo.delete(bankId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }

  async drawRandomQuestions(bankId: number, assistantId: number, count: number): Promise<Result<QuestionDrawDto[]>> {
    const owned = await this.assertOwnsBank(bankId, assistantId);
    if (!owned.ok) return owned;
    return this.questionRepo.drawRandom(bankId, count);
  }

  async addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.questionRepo.addQuestion(bankId, dto);
  }

  async addQuestionsBulk(assistantId: number, bankId: number, questions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    if (questions.length > 500) {
      return ErrCode(MessageCode.MAX_QUESTIONS_EXCEEDED);
    }
    return this.questionRepo.addQuestionsBulk(bankId, questions);
  }

  async updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.questionRepo.updateQuestion(bankId, questionId, dto);
  }

  async importBank(
    assistantId: number,
    subjectId: number,
    name: string,
    questions: ImportBankDto["questions"],
  ): Promise<Result<ImportBankResultDto>> {
    return this.bankWriteRepo.importBank({ assistantId, subjectId, name: name.trim(), questions });
  }

  async deleteQuestion(assistantId: number, bankId: number, questionId: number): Promise<Result<void>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    const result = await this.questionRepo.deleteQuestion(bankId, questionId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUESTION_NOT_FOUND);
    return Ok(undefined);
  }

  async getDeleteSummary(assistantId: number, bankId: number): Promise<Result<BankDeleteSummaryDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.bankReadRepo.getDeleteSummary(bankId);
  }

  async getAttemptsExport(assistantId: number, bankId: number): Promise<Result<BankAttemptExportRowDto[]>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.bankReadRepo.getAttemptsExport(bankId);
  }

  async linkBankToSubject(assistantId: number, bankId: number, targetSubjectId: number): Promise<Result<void>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, targetSubjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);

    return this.bankWriteRepo.linkSubject(bankId, targetSubjectId, assistantId);
  }

  async unlinkBankFromSubject(assistantId: number, bankId: number, targetSubjectId: number): Promise<Result<void>> {
    // Access is checked against the TARGET subject (not isOwner on the whole bank), so an
    // assistant who only reaches this bank via the linked subject can still remove that link.
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, targetSubjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);

    return this.bankWriteRepo.unlinkSubject(bankId, targetSubjectId);
  }
}
