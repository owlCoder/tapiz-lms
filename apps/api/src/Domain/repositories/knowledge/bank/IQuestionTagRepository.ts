import type { Result } from "../../../../shared/result";
import type { QuestionTag } from "../../../models/knowledge/QuestionTag";

export interface IQuestionTagRepository {
  listByBank(bankId: number): Promise<Result<QuestionTag[]>>;
  /** Owning bank of a tag, so the service can authorize by bank. Null when the tag is gone. */
  findBankIdByTag(tagId: number): Promise<Result<number | null>>;
  /** Owning bank of each question id, for authorizing question→tag assignment. */
  findBankIdsByQuestions(questionIds: number[]): Promise<Result<Map<number, number>>>;
  create(bankId: number, name: string, color: string): Promise<Result<QuestionTag>>;
  update(tagId: number, name: string, color: string): Promise<Result<QuestionTag>>;
  delete(tagId: number): Promise<Result<void>>;
  setTagsForQuestion(questionId: number, tagIds: number[]): Promise<Result<void>>;
  setBulkQuestionTags(assignments: Array<{ questionId: number; tagIds: number[] }>): Promise<Result<void>>;
  getTagsForQuestion(questionId: number): Promise<Result<QuestionTag[]>>;
  getTagsForQuestions(questionIds: number[]): Promise<Result<Map<number, QuestionTag[]>>>;
  drawRandomByTag(tagId: number, count: number, excludeQuestionIds?: number[]): Promise<Result<number[]>>;
}
