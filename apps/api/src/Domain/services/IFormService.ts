import { Result } from "../../core/Result";
import { CreateFormDto } from "../dto/forms/CreateFormDto";
import { FormDetailDto } from "../dto/forms/FormDetailDto";
import { FormQuestionDto } from "../dto/forms/FormQuestionDto";
import { FormResponseDto } from "../dto/forms/FormResponseDto";
import { FormSummaryDto } from "../dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../dto/forms/UpdateFormDto";

export interface IFormService {
  listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  getById(formId: number, assistantId: number): Promise<Result<FormDetailDto>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<void>>;
  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] }>>;
  getPublicForm(token: string): Promise<Result<FormDetailDto>>;
  submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>>;
}
