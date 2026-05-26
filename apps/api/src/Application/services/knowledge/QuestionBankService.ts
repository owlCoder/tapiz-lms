import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type {
  QuestionBankSummaryDto, QuestionBankDetailDto, QuestionDetailDto, QuestionDrawDto,
  CreateQuestionBankDto, UpdateQuestionBankDto, CreateQuestionDto, UpdateQuestionDto,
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

  async getBankDetail(bankId: number): Promise<Result<QuestionBankDetailDto>> {
    const result = await this.bankReadRepo.findById(bankId);
    if (!result.ok) return result;
    if (!result.value) return Err("Banka pitanja nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>> {
    if (!dto.name?.trim()) return Err("Naziv banke je obavezan", StatusByCode[ErrorCode.VALIDATION]);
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
    if (count < 1 || count > 100) return Err("Broj pitanja mora biti između 1 i 100", StatusByCode[ErrorCode.VALIDATION]);
    return this.questionRepo.drawRandom(bankId, count);
  }

  async addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!dto.text?.trim()) return Err("Tekst pitanja je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.options || dto.options.length < 2) return Err("Pitanje mora imati najmanje 2 opcije", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.options.some(o => o.is_correct)) return Err("Najmanje jedna opcija mora biti tačna", StatusByCode[ErrorCode.VALIDATION]);
    return this.questionRepo.addQuestion(bankId, dto);
  }

  async addQuestionsBulk(assistantId: number, bankId: number, questions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!Array.isArray(questions) || questions.length === 0) {
      return Err("Lista pitanja je obavezna", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (questions.length > 500) {
      return Err("Maksimalno 500 pitanja po zahtevu", StatusByCode[ErrorCode.VALIDATION]);
    }
    for (const dto of questions) {
      if (!dto.text?.trim()) return Err("Tekst pitanja je obavezan", StatusByCode[ErrorCode.VALIDATION]);
      if (!dto.options || dto.options.length < 2) return Err("Pitanje mora imati najmanje 2 opcije", StatusByCode[ErrorCode.VALIDATION]);
      if (!dto.options.some(o => o.is_correct)) return Err("Najmanje jedna opcija mora biti tačna", StatusByCode[ErrorCode.VALIDATION]);
    }
    return this.questionRepo.addQuestionsBulk(bankId, questions);
  }

  async updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (dto.options !== undefined) {
      if (dto.options.length < 2) return Err("Pitanje mora imati najmanje 2 opcije", StatusByCode[ErrorCode.VALIDATION]);
      if (!dto.options.some(o => o.is_correct)) return Err("Najmanje jedna opcija mora biti tačna", StatusByCode[ErrorCode.VALIDATION]);
    }
    return this.questionRepo.updateQuestion(questionId, bankId, dto);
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
}
