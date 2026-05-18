import type { Result } from "../../../shared/result";
import type { QuestionBank } from "../../models/QuestionBank";
import type { Question } from "../../models/Question";
import type { QuestionOption } from "../../models/QuestionOption";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../dto/knowledge/QuestionBankDto";

export interface IQuestionBankRepository {
  findBySubject(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>>;
  findById(id: number): Promise<Result<QuestionBankDetailDto | null>>;
  create(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>>;
  update(id: number, assistantId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;

  addQuestion(bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>>;
  updateQuestion(questionId: number, bankId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>>;
  deleteQuestion(questionId: number, bankId: number): Promise<Result<boolean>>;
  findQuestionsByIds(ids: number[]): Promise<Result<QuestionDetailDto[]>>;
  drawRandom(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>>;
}
