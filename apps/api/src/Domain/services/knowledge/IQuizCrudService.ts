import type { SubjectCaller } from "../../../Application/services/shared/SubjectAccessGuard";
import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../models/knowledge/Quiz";
import type { QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto } from "../../dto/knowledge/QuizDto";

export interface IQuizCrudService {
  getQuizzes(subjectId: number, caller: SubjectCaller): Promise<Result<QuizSummaryDto[]>>;
  getQuizzesPaged(subjectId: number, query: PageQuery, caller: SubjectCaller): Promise<Result<PageResult<QuizSummaryDto>>>;
  getQuizDetail(quizId: number, caller: SubjectCaller): Promise<Result<QuizDetailDto>>;
  createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>>;
  updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>>;
  deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>>;
}
