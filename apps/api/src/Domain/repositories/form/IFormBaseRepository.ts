import { Result } from "../../../shared/result";
import { FormSummaryDto } from "../../dto/forms/FormSummaryDto";
import { FormDetailDto } from "../../dto/forms/FormDetailDto";
import { CreateFormDto } from "../../dto/forms/CreateFormDto";
import { UpdateFormDto } from "../../dto/forms/UpdateFormDto";
import { FormShareDto } from "../../dto/forms/FormShareDto";
import { FormPermission, FormSharePermission } from "../../dto/forms/FormPermission";

export interface IFormBaseRepository {
  /** Returns forms the assistant owns or has been shared, each with the effective permission. */
  listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  /** Returns the form if the assistant owns it or has any share, with the effective permission. */
  findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>>;
  /** Owner or an assistant with an `edit` share may update; delete stays owner-only. */
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;

  /** owner > edit > view; null when the assistant has no access. */
  resolvePermission(formId: number, assistantId: number): Promise<Result<FormPermission | null>>;
  /** The form's owner_assistant_id and subject_id (for share authorization). */
  findOwnership(formId: number): Promise<Result<{ assistantId: number; subjectId: number | null } | null>>;
  findShares(formId: number): Promise<Result<FormShareDto[]>>;
  upsertShare(formId: number, assistantId: number, permission: FormSharePermission, sharedBy: number): Promise<Result<void>>;
  removeShare(formId: number, assistantId: number): Promise<Result<void>>;
}