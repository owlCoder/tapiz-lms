import type { Result } from "../../../../shared/result";
import type { QuestionBank } from "../../../models/knowledge/QuestionBank";
import type {
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  ImportBankDto,
  ImportBankResultDto,
} from "../../../dto/knowledge/QuestionBankDto";

export interface IQuestionBankWriteRepository {
  create(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>>;
  update(id: number, assistantId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
  importBank(dto: ImportBankDto): Promise<Result<ImportBankResultDto>>;
  linkSubject(bankId: number, subjectId: number, linkedByAssistantId: number): Promise<Result<void>>;
  unlinkSubject(bankId: number, subjectId: number): Promise<Result<void>>;
}
