import type { Result } from "../../../../shared/result";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
} from "../../../dto/knowledge/QuestionBankDto";

export interface IQuestionBankReadRepository {
  findBySubject(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>>;
  findById(id: number): Promise<Result<QuestionBankDetailDto | null>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
}
