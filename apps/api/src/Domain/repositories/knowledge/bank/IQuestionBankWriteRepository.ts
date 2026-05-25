import type { Result } from "@shared/result";
import type { QuestionBank } from "@Domain/models/QuestionBank";
import type {
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
} from "@Domain/dto/knowledge/QuestionBankDto";

export interface IQuestionBankWriteRepository {
  create(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>>;
  update(id: number, assistantId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
}
