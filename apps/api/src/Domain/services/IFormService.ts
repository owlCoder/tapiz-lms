import { Result } from "../../core/Result";
import {
  FormSummaryDto, FormDetailDto, CreateFormDto, UpdateFormDto, FormResponseDto, FormQuestionDto,
} from "../repositories/IFormRepository";

export interface IFormService {
  listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  getById(formId: number, assistantId: number): Promise<Result<FormDetailDto>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<void>>;
  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: any[]; responses: FormResponseDto[] }>>;
  getPublicForm(token: string): Promise<Result<FormDetailDto>>;
  submitResponse(token: string, answers: Record<string, any>, ip: string | null): Promise<Result<void>>;
}
