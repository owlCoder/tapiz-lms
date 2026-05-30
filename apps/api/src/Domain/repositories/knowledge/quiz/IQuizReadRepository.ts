import type { Result } from "../../../../shared/result";
import type { PageQuery, PageResult } from "../../../../shared/pagination";
import type {
  QuizSummaryDto,
  QuizDetailDto,
} from "../../../dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../dto/knowledge/QuestionBankDto";

export interface IQuizReadRepository {
  findBySubject(subjectId: number): Promise<Result<QuizSummaryDto[]>>;
  findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>>;
  findById(id: number): Promise<Result<QuizDetailDto | null>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
  findQuizQuestionsWithOptions(quizId: number): Promise<Result<QuestionDetailDto[]>>;
}
