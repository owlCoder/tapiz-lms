import { Result } from "@shared/result";
import { CreateFormDto } from "@Domain/dto/forms/CreateFormDto";
import { FormDetailDto } from "@Domain/dto/forms/FormDetailDto";
import { FormSummaryDto } from "@Domain/dto/forms/FormSummaryDto";
import { UpdateFormDto } from "@Domain/dto/forms/UpdateFormDto";

export interface IFormBaseService {
  listAll(): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  findById(formId: number): Promise<Result<FormDetailDto | null>>;
  update(formId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;
}