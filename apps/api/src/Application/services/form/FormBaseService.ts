import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import { FormShareDto, ShareFormDto } from "../../../Domain/dto/forms/FormShareDto";
import { IFormBaseRepository } from "../../../Domain/repositories/form/IFormBaseRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IFormBaseService } from "../../../Domain/services/form/IFormBaseService";
import { validateFormConditions } from "../../../Domain/utils/formConditions";

export class FormBaseService implements IFormBaseService {
  constructor(
    private formBaseRepo: IFormBaseRepository,
    private subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    return this.formBaseRepo.listForAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    // No question in a create payload has a real id yet, so no condition can validly
    // reference one — see validateFormConditions' doc comment.
    if (dto.questions?.some((q) => q.condition)) return ErrCode(MessageCode.FORM_CONDITION_INVALID);
    // `subjectId` comes from the client: a form shows up for that subject's students.
    if (dto.subjectId != null) {
      const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
      if (!access.ok) return access;
      if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    }
    return this.formBaseRepo.create(assistantId, dto);
  }

  async findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    return this.formBaseRepo.findByIdForAssistant(formId, assistantId);
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
    if (dto.questions) {
      const existing = await this.formBaseRepo.findByIdForAssistant(formId, assistantId);
      if (!existing.ok) return existing;
      if (!existing.value) return ErrCode(MessageCode.FORM_NOT_FOUND);
      const existingQuestionIds = new Set(existing.value.questions.map((q) => q.id));
      if (!validateFormConditions(dto.questions, existingQuestionIds)) {
        return ErrCode(MessageCode.FORM_CONDITION_INVALID);
      }
    }
    return this.formBaseRepo.update(formId, assistantId, dto);
  }

  async delete(formId: number, assistantId: number): Promise<Result<boolean>> {
    return this.formBaseRepo.delete(formId, assistantId);
  }

  // ── Sharing ─────────────────────────────────────────────────────────────────
  // Only the owner may view/manage shares. Recipients must be assistants of the
  // form's subject (mirrors document sharing). A form without a subject can't be shared.

  private async loadOwnedForm(formId: number, ownerId: number): Promise<Result<{ assistantId: number; subjectId: number | null }>> {
    const owned = await this.formBaseRepo.findOwnership(formId);
    if (!owned.ok) return owned;
    if (!owned.value) return ErrCode(MessageCode.FORM_NOT_FOUND);
    if (owned.value.assistantId !== ownerId) return ErrCode(MessageCode.ACCESS_DENIED);
    return Ok(owned.value);
  }

  async listShares(formId: number, ownerId: number): Promise<Result<FormShareDto[]>> {
    const owned = await this.loadOwnedForm(formId, ownerId);
    if (!owned.ok) return owned;
    return this.formBaseRepo.findShares(formId);
  }

  async share(formId: number, ownerId: number, dto: ShareFormDto): Promise<Result<void>> {
    const owned = await this.loadOwnedForm(formId, ownerId);
    if (!owned.ok) return owned;
    if (dto.assistantId === ownerId) {
      return ErrCode(MessageCode.CANNOT_SHARE_WITH_SELF);
    }
    if (owned.value.subjectId == null) {
      return ErrCode(MessageCode.FORM_NOT_LINKED);
    }
    const member = await this.subjectAssistantRepo.hasAccess(dto.assistantId, owned.value.subjectId);
    if (!member.ok) return member;
    if (!member.value) return ErrCode(MessageCode.RECIPIENT_NOT_ASSISTANT);
    return this.formBaseRepo.upsertShare(formId, dto.assistantId, dto.permission, ownerId);
  }

  async unshare(formId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> {
    const owned = await this.loadOwnedForm(formId, ownerId);
    if (!owned.ok) return owned;
    return this.formBaseRepo.removeShare(formId, targetAssistantId);
  }
}