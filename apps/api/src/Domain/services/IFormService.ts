import { Result } from "../../core/Result";
import { CreateFormDto } from "../dto/forms/CreateFormDto";
import { FormDetailDto } from "../dto/forms/FormDetailDto";
import { FormResponseDto } from "../dto/forms/FormResponseDto";
import { FormSummaryDto } from "../dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../dto/forms/UpdateFormDto";

export interface IFormService {
  listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  getById(formId: number, assistantId: number): Promise<Result<FormDetailDto>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<void>>;
  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: any[]; responses: FormResponseDto[] }>>;
  getPublicForm(token: string): Promise<Result<FormDetailDto>>;
  getPublicFormBySlug(slug: string): Promise<Result<FormDetailDto>>;
  submitResponse(token: string, answers: Record<string, any>, ip: string | null): Promise<Result<void>>;
}
