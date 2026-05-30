import { Result } from "../../../shared/result";
import { CreateFormDto } from "../../dto/forms/CreateFormDto";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";
import { FormSummaryDto } from "../../dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../../dto/forms/UpdateFormDto";

export interface IFormBaseService {
  listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;
}