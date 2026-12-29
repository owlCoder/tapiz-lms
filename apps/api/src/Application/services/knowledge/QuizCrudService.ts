import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../../Domain/models/knowledge/Quiz";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizCrudService } from "../../../Domain/services/knowledge/IQuizCrudService";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { SubjectAccessGuard, SubjectCaller } from "../shared/SubjectAccessGuard";
import { assertColumnInSubject } from "../shared/assertColumnInSubject";
import { invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { QUIZ_CACHE_TTL_S, quizDetailKey, quizQuestionsKey } from "../../../Infrastructure/cache/quizCacheKeys";
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";

export class QuizCrudService implements IQuizCrudService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizWriteRepo: IQuizWriteRepository,
    private readonly bankReadRepo: IQuestionBankReadRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly questionRepo: Pick<IQuestionRepository, "findBankIdsByQuestionIds">,
    private readonly access: SubjectAccessGuard,
  ) {}

  /**
   * Question ids are sequential, so a teacher may only use questions from banks of subjects
   * they teach. Anything else would hand them another course's exam and its answers.
   */
  private async validateQuestions(assistantId: number, questionIds: number[]): Promise<Result<void>> {
    if (questionIds.length === 0) return Ok(undefined);
    const bankIds = await this.questionRepo.findBankIdsByQuestionIds(questionIds);
    if (!bankIds.ok) return bankIds;
    // Same rule as opening the bank itself: otherwise a quiz hands out its questions and answers.
    for (const bankId of bankIds.value) {
      const owner = await this.bankReadRepo.isOwner(bankId, assistantId);
      if (!owner.ok) return owner;
      if (!owner.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);
    }
    return Ok(undefined);
  }

  private async validateDrawMode(assistantId: number, dto: CreateQuizDto | UpdateQuizDto): Promise<Result<void>> {
    if (dto.drawMode !== "bank") return Ok(undefined);
    if (!dto.drawBankId) return ErrCode(MessageCode.INVALID_DRAW_BANK_ID);
    const ownerResult = await this.bankReadRepo.isOwner(dto.drawBankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }

  async getQuizzes(subjectId: number, caller: SubjectCaller): Promise<Result<QuizSummaryDto[]>> {
    const allowed = await this.access.ensure(subjectId, caller);
    if (!allowed.ok) return allowed;
    return this.quizReadRepo.findBySubject(subjectId);
  }

  async getQuizzesPaged(subjectId: number, query: PageQuery, caller: SubjectCaller): Promise<Result<PageResult<QuizSummaryDto>>> {
    const allowed = await this.access.ensure(subjectId, caller);
    if (!allowed.ok) return allowed;
    return this.quizReadRepo.findBySubjectPaged(subjectId, query);
  }

  async getQuizDetail(quizId: number, caller: SubjectCaller): Promise<Result<QuizDetailDto>> {
    const result = await this.quizReadRepo.findById(quizId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND);
    const allowed = await this.access.ensure(result.value.subject_id, caller);
    if (!allowed.ok) return allowed;
    return Ok(result.value);
  }

  async createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    const allowed = await this.access.ensure(subjectId, { id: assistantId, role: "assistant" });
    if (!allowed.ok) return allowed;
    const questionResult = await this.validateQuestions(assistantId, dto.drawMode === "bank" ? [] : dto.questionIds ?? []);
    if (!questionResult.ok) return questionResult;
    const drawModeResult = await this.validateDrawMode(assistantId, dto);
    if (!drawModeResult.ok) return drawModeResult;
    if (!dto.isPractice && dto.scoreColumnId) {
      const columnResult = await assertColumnInSubject(this.scoreColumnRepo, subjectId, dto.scoreColumnId);
      if (!columnResult.ok) return columnResult;
    }
    const questionIds = dto.drawMode === "bank" ? [] : dto.questionIds;
    return this.quizWriteRepo.create(assistantId, subjectId, {
      ...dto,
      title: dto.title.trim(),
      questionIds,
      // Practice quizzes are ungraded by definition; a lingering scoreColumnId would make the
      // submit buffer write a grade for every retry.
      ...(dto.isPractice ? { scoreColumnId: undefined } : {}),
    });
  }

  async updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);
    const drawModeResult = await this.validateDrawMode(assistantId, dto);
    if (!drawModeResult.ok) return drawModeResult;
    const questionIds = dto.drawMode === "bank" ? [] : dto.questionIds;
    const patch = dto.drawMode !== undefined ? { ...dto, questionIds } : { ...dto };
    if (patch.questionIds && patch.questionIds.length > 0) {
      const current = await this.quizReadRepo.findById(quizId);
      if (!current.ok) return current;
      // Questions already on the quiz stay usable; only newly added ones are checked.
      const linked = new Set(current.value?.questionIds ?? []);
      const questionResult = await this.validateQuestions(assistantId, patch.questionIds.filter((id) => !linked.has(id)));
      if (!questionResult.ok) return questionResult;
    }
    // Switching a graded quiz to practice must also clear the link, even when this patch never
    // mentions scoreColumnId — otherwise the column stays attached and keeps receiving grades.
    if (dto.isPractice === true) patch.scoreColumnId = null;
    if (patch.scoreColumnId) {
      const quiz = await this.quizReadRepo.findById(quizId);
      if (!quiz.ok) return quiz;
      if (!quiz.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND);
      // Only a new link is checked, so editing an older quiz that already carries one still saves.
      if (patch.scoreColumnId !== quiz.value.scoreColumnId) {
        const columnResult = await assertColumnInSubject(this.scoreColumnRepo, quiz.value.subject_id, patch.scoreColumnId);
        if (!columnResult.ok) return columnResult;
      }
    }
    const result = await this.quizWriteRepo.update(quizId, assistantId, patch);
    if (result.ok) {
      runInBackground("quiz-cache-invalidate-detail-update", invalidate(quizDetailKey(quizId)));
      runInBackground("quiz-cache-invalidate-questions-update", invalidate(quizQuestionsKey(quizId)));
      // Best-effort warm-up: if the quiz is now open, populate both cache keys so the
      // first burst of students hitting startAttempt all see Valkey hits (0 DB).
      runInBackground("quiz-cache-warm-on-update", this._warmCacheIfOpen(quizId));
    }
    return result;
  }

  async deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> {
    const result = await this.quizWriteRepo.delete(quizId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);
    runInBackground("quiz-cache-invalidate-detail-delete", invalidate(quizDetailKey(quizId)));
    runInBackground("quiz-cache-invalidate-questions-delete", invalidate(quizQuestionsKey(quizId)));
    return Ok(undefined);
  }

  // Fetches quiz+questions from DB and writes both Valkey keys if the quiz is open.
  // Called fire-and-forget after updateQuiz — Valkey down is non-fatal.
  // Questions are fetched only after confirming the quiz is open, avoiding a wasted join
  // when the quiz is in draft/closed/archived state.
  private async _warmCacheIfOpen(quizId: number): Promise<void> {
    const detailResult = await this.quizReadRepo.findById(quizId);
    if (!detailResult.ok || !detailResult.value) return;
    if (detailResult.value.status !== "open") return;

    const valkey = getValkeyClient();

    // Bank-mode quizzes draw fresh per attempt — never freeze a "first draw" into the
    // shared questions cache key, or every student would get the same sample forever.
    if (detailResult.value.drawMode === "bank") {
      await valkey.setex(quizDetailKey(quizId), QUIZ_CACHE_TTL_S, JSON.stringify(detailResult.value));
      return;
    }

    const questionsResult = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
    if (!questionsResult.ok) return;

    await Promise.all([
      valkey.setex(quizDetailKey(quizId),    QUIZ_CACHE_TTL_S, JSON.stringify(detailResult.value)),
      valkey.setex(quizQuestionsKey(quizId), QUIZ_CACHE_TTL_S, JSON.stringify(questionsResult.value)),
    ]);
  }
}
