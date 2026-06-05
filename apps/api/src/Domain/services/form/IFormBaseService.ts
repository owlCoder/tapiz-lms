import { Result } from "../../../shared/result";
import { CreateFormDto } from "../../dto/forms/CreateFormDto";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";
import { FormSummaryDto } from "../../dto/forms/FormSummaryDto";
import { UpdateFormDto } from "../../dto/forms/UpdateFormDto";
import { FormShareDto, ShareFormDto } from "../../dto/forms/FormShareDto";

export interface IFormBaseService {
  listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;

  listShares(formId: number, ownerId: number): Promise<Result<FormShareDto[]>>;
  share(formId: number, ownerId: number, dto: ShareFormDto): Promise<Result<void>>;
  unshare(formId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;
}