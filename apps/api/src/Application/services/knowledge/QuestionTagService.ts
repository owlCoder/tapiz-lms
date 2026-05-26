import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionTagRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionTagRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import type { QuestionTag } from "../../../Domain/models/QuestionTag";
import type { QuestionDrawDto } from "../../../Domain/dto/knowledge/QuestionBankDto";

export class QuestionTagService implements IQuestionTagService {
  constructor(
    private readonly bankRepo: IQuestionBankReadRepository,
    private readonly tagRepo: IQuestionTagRepository,
    private readonly questionRepo: IQuestionRepository,
  ) {}

  async listTags(bankId: number, assistantId: number): Promise<Result<QuestionTag[]>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.tagRepo.listByBank(bankId);
  }

  async createTag(bankId: number, assistantId: number, name: string, color = "#6366f1"): Promise<Result<QuestionTag>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.tagRepo.create(bankId, name, color);
  }

  async deleteTag(tagId: number, assistantId: number): Promise<Result<void>> {
    void assistantId;
    return this.tagRepo.delete(tagId);
  }

  async setQuestionTags(questionId: number, assistantId: number, tagIds: number[]): Promise<Result<void>> {
    void assistantId;
    return this.tagRepo.setTagsForQuestion(questionId, tagIds);
  }

  async drawByDistribution(
    bankId: number,
    assistantId: number,
    distribution: { tagId: number; count: number }[],
  ): Promise<Result<QuestionDrawDto[]>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const idSet = new Set<number>();
    for (const { tagId, count } of distribution) {
      const result = await this.tagRepo.drawRandomByTag(tagId, count);
      if (!result.ok) return result;
      result.value.forEach(id => idSet.add(id));
    }

    if (idSet.size === 0) return Ok([]);
    const questionsResult = await this.questionRepo.findQuestionsByIds(Array.from(idSet));
    if (!questionsResult.ok) return questionsResult;

    const taggedQuestions: QuestionDrawDto[] = [];
    for (const question of questionsResult.value) {
      const tagsResult = await this.tagRepo.getTagsForQuestion(question.id);
      if (!tagsResult.ok) return tagsResult;
      taggedQuestions.push({
        id: question.id,
        text: question.text,
        type: question.type,
        points: question.points,
        tags: tagsResult.value.map((tag) => ({
          id: tag.id,
          name: tag.name,
          color: tag.color,
        })),
      });
    }

    return Ok(taggedQuestions);
  }
}
