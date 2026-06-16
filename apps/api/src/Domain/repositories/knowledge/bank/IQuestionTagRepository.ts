import type { Result } from "../../../../shared/result";
import type { QuestionTag } from "../../../models/QuestionTag";

export interface IQuestionTagRepository {
  listByBank(bankId: number): Promise<Result<QuestionTag[]>>;
  create(bankId: number, name: string, color: string): Promise<Result<QuestionTag>>;
  update(tagId: number, name: string, color: string): Promise<Result<QuestionTag>>;
  delete(tagId: number): Promise<Result<void>>;
  setTagsForQuestion(questionId: number, tagIds: number[]): Promise<Result<void>>;
  setBulkQuestionTags(assignments: Array<{ questionId: number; tagIds: number[] }>): Promise<Result<void>>;
  getTagsForQuestion(questionId: number): Promise<Result<QuestionTag[]>>;
  getTagsForQuestions(questionIds: number[]): Promise<Result<Map<number, QuestionTag[]>>>;
  drawRandomByTag(tagId: number, count: number, excludeQuestionIds?: number[]): Promise<Result<number[]>>;
}
