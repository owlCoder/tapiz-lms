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
  updateQuestion(bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>>;
  deleteQuestion(bankId: number, questionId: number): Promise<Result<boolean>>;
  findQuestionsByIds(ids: number[]): Promise<Result<QuestionDetailDto[]>>;
  findBankIdsByQuestionIds(ids: number[]): Promise<Result<number[]>>;
  /**
   * Like `findQuestionsByIds`, but additionally constrained to one bank.
   *
   * `QuestionDetailDto` carries no `bank_id`, so a caller that has proven ownership of bank A
   * cannot verify in application code that the ids it was handed are not from bank B. That
   * check has to happen in SQL, which is what this method is for: ids outside `bankId` are
   * simply not returned. Used by the flashcard publish path, where the questions being read
   * are answer-key material.
   */
  findQuestionsByIdsInBank(bankId: number, ids: number[]): Promise<Result<QuestionDetailDto[]>>;
  findQuestionsPaged(bankId: number, query: PageQuery & { search?: string }): Promise<Result<PageResult<QuestionDetailDto>>>;
  drawRandom(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>>;
  drawByBankAndTags(bankId: number, tagIds: number[], count: number): Promise<Result<QuestionDrawDto[]>>;
}
