import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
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
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.tagRepo.listByBank(bankId);
  }

  async createTag(bankId: number, assistantId: number, name: string, color = "#6366f1"): Promise<Result<QuestionTag>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return this.tagRepo.create(bankId, name, color);
  }

  /** Tags carry no assistant of their own, so authorize them through the bank that owns them. */
  private async assertOwnsBank(bankId: number, assistantId: number): Promise<Result<void>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }

  private async assertOwnsTag(tagId: number, assistantId: number): Promise<Result<void>> {
    const bankResult = await this.tagRepo.findBankIdByTag(tagId);
    if (!bankResult.ok) return bankResult;
    if (bankResult.value === null) return ErrCode(MessageCode.TAG_NOT_FOUND);
    return this.assertOwnsBank(bankResult.value, assistantId);
  }

  /**
   * Authorizes a question→tag write: the caller must own every question being retagged and
   * every tag being applied. Banks are deduped so a bulk call costs one `isOwner` per distinct
   * bank rather than one per question.
   */
  private async assertOwnsQuestionsAndTags(
    questionIds: number[],
    tagIds: number[],
    assistantId: number,
  ): Promise<Result<void>> {
    const bankIdsResult = await this.tagRepo.findBankIdsByQuestions(questionIds);
    if (!bankIdsResult.ok) return bankIdsResult;
    const bankIds = new Set<number>();
    for (const questionId of questionIds) {
      const bankId = bankIdsResult.value.get(questionId);
      if (bankId === undefined) return ErrCode(MessageCode.QUESTION_NOT_FOUND);
      bankIds.add(bankId);
    }

    // A tag from a bank the caller does not own would otherwise let them attach a foreign
    // tag to their own question, which leaks that tag's existence and name back to them.
    for (const tagId of tagIds) {
      const tagBankResult = await this.tagRepo.findBankIdByTag(tagId);
      if (!tagBankResult.ok) return tagBankResult;
      if (tagBankResult.value === null) return ErrCode(MessageCode.TAG_NOT_FOUND);
      bankIds.add(tagBankResult.value);
    }

    for (const bankId of bankIds) {
      const owned = await this.assertOwnsBank(bankId, assistantId);
      if (!owned.ok) return owned;
    }
    return Ok(undefined);
  }

  async updateTag(tagId: number, assistantId: number, name: string, color: string): Promise<Result<QuestionTag>> {
    const owned = await this.assertOwnsTag(tagId, assistantId);
    if (!owned.ok) return owned;
    return this.tagRepo.update(tagId, name, color);
  }

  async deleteTag(tagId: number, assistantId: number): Promise<Result<void>> {
    const owned = await this.assertOwnsTag(tagId, assistantId);
    if (!owned.ok) return owned;
    return this.tagRepo.delete(tagId);
  }

  async setQuestionTags(questionId: number, assistantId: number, tagIds: number[]): Promise<Result<void>> {
    const owned = await this.assertOwnsQuestionsAndTags([questionId], tagIds, assistantId);
    if (!owned.ok) return owned;
    return this.tagRepo.setTagsForQuestion(questionId, tagIds);
  }

  async setBulkQuestionTags(
    assistantId: number,
    assignments: Array<{ questionId: number; tagIds: number[] }>,
  ): Promise<Result<void>> {
    const owned = await this.assertOwnsQuestionsAndTags(
      assignments.map((a) => a.questionId),
      [...new Set(assignments.flatMap((a) => a.tagIds))],
      assistantId,
    );
    if (!owned.ok) return owned;
    return this.tagRepo.setBulkQuestionTags(assignments);
  }

  async drawByDistribution(
    bankId: number,
    assistantId: number,
    distribution: TagDistributionEntryDto[],
  ): Promise<Result<QuestionDrawDto[]>> {
    const ownerResult = await this.bankRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);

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
