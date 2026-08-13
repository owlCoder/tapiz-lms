import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { QuestionBank } from "../../models/knowledge/QuestionBank";
import type {
  QuestionBankSummaryDto, QuestionBankDetailDto, QuestionDetailDto, QuestionDrawDto,
  CreateQuestionBankDto, UpdateQuestionBankDto, CreateQuestionDto, UpdateQuestionDto,
  ImportBankDto, ImportBankResultDto, BankDeleteSummaryDto, BankAttemptExportRowDto,
} from "../../dto/knowledge/QuestionBankDto";

export interface IQuestionBankService {
  getBanks(subjectId: number, assistantId: number): Promise<Result<QuestionBankSummaryDto[]>>;
  getBanksPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<QuestionBankSummaryDto>>>;
  getQuestionsPaged(bankId: number, assistantId: number, query: PageQuery & { search?: string }): Promise<Result<PageResult<QuestionDetailDto>>>;
  getBankDetail(bankId: number, assistantId: number): Promise<Result<QuestionBankDetailDto>>;
  createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>>;
  updateBank(assistantId: number, bankId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>>;
  deleteBank(assistantId: number, bankId: number): Promise<Result<void>>;
  drawRandomQuestions(bankId: number, assistantId: number, count: number): Promise<Result<QuestionDrawDto[]>>;
  addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>>;
  addQuestionsBulk(assistantId: number, bankId: number, questions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>>;
  updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>>;
  deleteQuestion(assistantId: number, bankId: number, questionId: number): Promise<Result<void>>;
  importBank(assistantId: number, subjectId: number, name: string, questions: ImportBankDto["questions"]): Promise<Result<ImportBankResultDto>>;
  getDeleteSummary(assistantId: number, bankId: number): Promise<Result<BankDeleteSummaryDto>>;
  getAttemptsExport(assistantId: number, bankId: number): Promise<Result<BankAttemptExportRowDto[]>>;
  linkBankToSubject(assistantId: number, bankId: number, targetSubjectId: number): Promise<Result<void>>;
  unlinkBankFromSubject(assistantId: number, bankId: number, targetSubjectId: number): Promise<Result<void>>;
}
