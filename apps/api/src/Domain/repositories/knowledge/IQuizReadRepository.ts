import type { Result } from "../../../shared/result";
import type { Quiz } from "../../models/Quiz";
import type {
  QuizSummaryDto,
  QuizDetailDto,
} from "../../dto/knowledge/QuizDto";

export interface IQuizReadRepository {
  findBySubject(subjectId: number, assistantId?: number): Promise<Result<QuizSummaryDto[]>>;
  findById(id: number): Promise<Result<QuizDetailDto | null>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
  getQuizQuestionIds(quizId: number): Promise<Result<number[]>>;
}
