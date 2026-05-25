import type { Result } from "@shared/result";
import type { Quiz } from "@Domain/models/Quiz";
import type {
  CreateQuizDto,
  UpdateQuizDto,
} from "@Domain/dto/knowledge/QuizDto";

export interface IQuizWriteRepository {
  create(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>>;
  update(id: number, assistantId: number, dto: UpdateQuizDto): Promise<Result<Quiz>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
}
