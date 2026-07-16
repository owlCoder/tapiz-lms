import type { Result } from "../../../../shared/result";
import type { PageQuery, PageResult } from "../../../../shared/pagination";
import type {
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../../dto/knowledge/QuestionBankDto";

export interface IQuestionRepository {
  addQuestion(bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>>;
  addQuestionsBulk(bankId: number, questions: CreateQuestionDto[]): Promise<Result<QuestionDetailDto[]>>;
  updateQuestion(questionId: number, bankId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>>;
  deleteQuestion(questionId: number, bankId: number): Promise<Result<boolean>>;
  findQuestionsByIds(ids: number[]): Promise<Result<QuestionDetailDto[]>>;
  findQuestionsPaged(bankId: number, query: PageQuery & { search?: string }): Promise<Result<PageResult<QuestionDetailDto>>>;
  drawRandom(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>>;
  drawByBankAndTags(bankId: number, tagIds: number[], count: number): Promise<Result<QuestionDrawDto[]>>;
}
