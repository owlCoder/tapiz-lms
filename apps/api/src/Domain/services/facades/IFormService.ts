import { Result } from "../../../core/Result";
import { CreateFormDto } from "../../dto/forms/CreateFormDto";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";
import { FormQuestionDto } from "../../dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../dto/forms/FormResponseDto";
import { FormSummaryDto } from "../../dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../../dto/forms/UpdateFormDto";

export interface IFormService {
  // FormBaseService
  listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  findById(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;

  // FormResponseService
  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>>;
  submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>>;

  // FormPublicService
  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>>;
}