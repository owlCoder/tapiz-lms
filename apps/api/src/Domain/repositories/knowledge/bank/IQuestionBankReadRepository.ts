import type { Result } from "../../../../shared/result";
import type { PageQuery, PageResult } from "../../../../shared/pagination";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  BankDeleteSummaryDto,
  BankAttemptExportRowDto,
} from "../../../dto/knowledge/QuestionBankDto";

export interface IQuestionBankReadRepository {
  findBySubject(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>>;
  findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuestionBankSummaryDto>>>;
  findById(id: number): Promise<Result<QuestionBankDetailDto | null>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
  getDeleteSummary(bankId: number): Promise<Result<BankDeleteSummaryDto>>;
  getAttemptsExport(bankId: number): Promise<Result<BankAttemptExportRowDto[]>>;
}
