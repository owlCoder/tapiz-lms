import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionTagRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionTagRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import type { QuestionTag } from "../../../Domain/models/QuestionTag";
import type { QuestionDrawDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { TagDistributionEntryDto } from "../../../Domain/dto/knowledge/QuestionTagPayloadDto";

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

  async updateTag(tagId: number, assistantId: number, name: string, color: string): Promise<Result<QuestionTag>> {
    void assistantId;
    return this.tagRepo.update(tagId, name, color);
  }

  async deleteTag(tagId: number, assistantId: number): Promise<Result<void>> {
    void assistantId;
    return this.tagRepo.delete(tagId);
  }

  async setQuestionTags(questionId: number, assistantId: number, tagIds: number[]): Promise<Result<void>> {
    void assistantId;
    return this.tagRepo.setTagsForQuestion(questionId, tagIds);
  }

  async setBulkQuestionTags(assignments: Array<{ questionId: number; tagIds: number[] }>): Promise<Result<void>> {
    return this.tagRepo.setBulkQuestionTags(assignments);
  }

  async drawByDistribution(
    bankId: number,
    assistantId: number,
    distribution: TagDistributionEntryDto[],
  ): Promise<Result<QuestionDrawDto[]>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const idSet = new Set<number>();
    for (const { tagId, count } of distribution) {
      if (count <= 0) continue;
      const result = await this.tagRepo.drawRandomByTag(tagId, count, Array.from(idSet));
      if (!result.ok) return result;
      if (result.value.length < count) {
        return Err(
          "Nema dovoljno jedinstvenih pitanja za traženu raspodelu tagova",
          StatusByCode[ErrorCode.VALIDATION],
        );
      }
      result.value.forEach((id) => idSet.add(id));
    }

    if (idSet.size === 0) return Ok([]);
    const questionsResult = await this.questionRepo.findQuestionsByIds(Array.from(idSet));
    if (!questionsResult.ok) return questionsResult;

    const tagsResult = await this.tagRepo.getTagsForQuestions(questionsResult.value.map((question) => question.id));
    if (!tagsResult.ok) return tagsResult;

    const drawn: QuestionDrawDto[] = questionsResult.value.map((question) => ({
      id: question.id,
      text: question.text,
      type: question.type,
      points: question.points,
      tags: (tagsResult.value.get(question.id) ?? []).map((tag) => ({
        id: tag.id,
        name: tag.name,
        color: tag.color,
      })),
    }));

    for (let i = drawn.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [drawn[i], drawn[j]] = [drawn[j], drawn[i]];
    }

    return Ok(drawn);
  }
}
