import type { Result } from "../../../shared/result";
import type { QuestionTag } from "../../models/QuestionTag";
import type { QuestionDrawDto } from "../../dto/knowledge/QuestionBankDto";

export interface IQuestionTagService {
  listTags(bankId: number, assistantId: number): Promise<Result<QuestionTag[]>>;
  createTag(bankId: number, assistantId: number, name: string, color?: string): Promise<Result<QuestionTag>>;
  deleteTag(tagId: number, assistantId: number): Promise<Result<void>>;
  setQuestionTags(questionId: number, assistantId: number, tagIds: number[]): Promise<Result<void>>;
  drawByDistribution(bankId: number, assistantId: number, distribution: { tagId: number; count: number }[]): Promise<Result<QuestionDrawDto[]>>;
}
