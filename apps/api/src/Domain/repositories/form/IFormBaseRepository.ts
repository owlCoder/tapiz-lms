import { Result } from "@shared/result";
import { FormSummaryDto } from "@Domain/dto/forms/FormSummaryDto";
import { FormDetailDto } from "@Domain/dto/forms/FormDetailDto";
import { CreateFormDto } from "@Domain/dto/forms/CreateFormDto";
import { UpdateFormDto } from "@Domain/dto/forms/UpdateFormDto";

export interface IFormBaseRepository {
  listAll(): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  findById(formId: number): Promise<Result<FormDetailDto | null>>;
  update(formId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;
}