import type { Result } from "../../../shared/result";
import type { QuestionTag } from "../../models/knowledge/QuestionTag";
import type { QuestionDrawDto } from "../../dto/knowledge/QuestionBankDto";
import type { TagDistributionEntryDto } from "../../dto/knowledge/QuestionTagPayloadDto";

export interface IQuestionTagService {
  listTags(bankId: number, assistantId: number): Promise<Result<QuestionTag[]>>;
  createTag(bankId: number, assistantId: number, name: string, color?: string): Promise<Result<QuestionTag>>;
  updateTag(tagId: number, assistantId: number, name: string, color: string): Promise<Result<QuestionTag>>;
  deleteTag(tagId: number, assistantId: number): Promise<Result<void>>;
  setQuestionTags(questionId: number, assistantId: number, tagIds: number[]): Promise<Result<void>>;
  setBulkQuestionTags(assistantId: number, assignments: Array<{ questionId: number; tagIds: number[] }>): Promise<Result<void>>;
  drawByDistribution(bankId: number, assistantId: number, distribution: TagDistributionEntryDto[]): Promise<Result<QuestionDrawDto[]>>;
}
