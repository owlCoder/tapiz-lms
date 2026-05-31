import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../../Domain/models/Quiz";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizCrudService } from "../../../Domain/services/knowledge/IQuizCrudService";
import { invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";

const quizDetailKey = (id: number) => cacheKey("quiz", id, "detail");
const quizQuestionsKey = (id: number) => cacheKey("quiz", id, "questions");

export class QuizCrudService implements IQuizCrudService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizWriteRepo: IQuizWriteRepository,
  ) {}

  getQuizzes(subjectId: number): Promise<Result<QuizSummaryDto[]>> {
    return this.quizReadRepo.findBySubject(subjectId);
  }

  getQuizzesPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>> {
    return this.quizReadRepo.findBySubjectPaged(subjectId, query);
  }

  async getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>> {
    const result = await this.quizReadRepo.findById(quizId);
    if (!result.ok) return result;
    if (!result.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    return this.quizWriteRepo.create(assistantId, subjectId, { ...dto, title: dto.title.trim() });
  }

  async updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.quizWriteRepo.update(quizId, assistantId, dto);
    if (result.ok) {
      invalidate(quizDetailKey(quizId)).catch(() => {});
      invalidate(quizQuestionsKey(quizId)).catch(() => {});
    }
    return result;
  }

  async deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> {
    const result = await this.quizWriteRepo.delete(quizId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    invalidate(quizDetailKey(quizId)).catch(() => {});
    invalidate(quizQuestionsKey(quizId)).catch(() => {});
    return Ok(undefined);
  }
}
