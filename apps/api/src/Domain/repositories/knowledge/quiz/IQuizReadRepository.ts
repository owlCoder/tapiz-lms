import type { Result } from "../../../../shared/result";
import type { PageQuery, PageResult } from "../../../../shared/pagination";
import type {
  QuizSummaryDto,
  QuizDetailDto,
} from "../../../dto/knowledge/QuizDto";

export interface IQuizReadRepository {
  findBySubject(subjectId: number): Promise<Result<QuizSummaryDto[]>>;
  findBySubjectPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>>;
  findById(id: number): Promise<Result<QuizDetailDto | null>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
  getQuizQuestionIds(quizId: number): Promise<Result<number[]>>;
}
