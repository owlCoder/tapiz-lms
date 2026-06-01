import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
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
  ) {}

  getBanks(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>> {
    return this.bankReadRepo.findBySubject(subjectId);
  }

  getBanksPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuestionBankSummaryDto>>> {
    return this.bankReadRepo.findBySubjectPaged(subjectId, query);
  }

  getQuestionsPaged(bankId: number, query: PageQuery): Promise<Result<PageResult<QuestionDetailDto>>> {
    return this.questionRepo.findQuestionsPaged(bankId, query);
  }

  async getBankDetail(bankId: number): Promise<Result<QuestionBankDetailDto>> {
    const result = await this.bankReadRepo.findById(bankId);
    if (!result.ok) return result;
    if (!result.value) return Err("Banka pitanja nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>> {
    return this.bankWriteRepo.create(assistantId, subjectId, { name: dto.name.trim() });
  }

  async updateBank(assistantId: number, bankId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.bankWriteRepo.update(bankId, assistantId, dto);
  }

  async deleteBank(assistantId: number, bankId: number): Promise<Result<void>> {
    const result = await this.bankWriteRepo.delete(bankId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }

  async drawRandomQuestions(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>> {
    return this.questionRepo.drawRandom(bankId, count);
  }

  async addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.questionRepo.addQuestion(bankId, dto);
  }

  async addQuestionsBulk(assistantId: number, bankId: number, questions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (questions.length > 500) {
      return Err("Maksimalno 500 pitanja po zahtevu", StatusByCode[ErrorCode.VALIDATION]);
    }
    return this.questionRepo.addQuestionsBulk(bankId, questions);
  }

  async updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.questionRepo.updateQuestion(questionId, bankId, dto);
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
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.questionRepo.deleteQuestion(questionId, bankId);
    if (!result.ok) return result;
    if (!result.value) return Err("Pitanje nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(undefined);
  }

  async getDeleteSummary(assistantId: number, bankId: number): Promise<Result<BankDeleteSummaryDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.bankReadRepo.getDeleteSummary(bankId);
  }

  async getAttemptsExport(assistantId: number, bankId: number): Promise<Result<BankAttemptExportRowDto[]>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.bankReadRepo.getAttemptsExport(bankId);
  }
}
