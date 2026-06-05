import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { FormSummaryDto } from "../../../Domain/dto/forms/FormSummaryDto";
import { FormDetailDto } from "../../../Domain/dto/forms/FormDetailDto";
import { CreateFormDto } from "../../../Domain/dto/forms/CreateFormDto";
import { UpdateFormDto } from "../../../Domain/dto/forms/UpdateFormDto";
import { FormShareDto, ShareFormDto } from "../../../Domain/dto/forms/FormShareDto";
import { IFormBaseRepository } from "../../../Domain/repositories/form/IFormBaseRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IFormBaseService } from "../../../Domain/services/form/IFormBaseService";

export class FormBaseService implements IFormBaseService {
  constructor(
    private formBaseRepo: IFormBaseRepository,
    private subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async listForAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>> {
    return this.formBaseRepo.listForAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>> {
    return this.formBaseRepo.create(assistantId, dto);
  }

  async findByIdForAssistant(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>> {
    return this.formBaseRepo.findByIdForAssistant(formId, assistantId);
  }

  async update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>> {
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
    if (!owned.value) return Err("Forma nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (owned.value.assistantId !== ownerId) return Err("Nemate dozvolu za ovu radnju", StatusByCode[ErrorCode.FORBIDDEN]);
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
      return Err("Ne možete podeliti formu sa samim sobom", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (owned.value.subjectId == null) {
      return Err("Forma nije vezana za predmet pa se ne može deliti", StatusByCode[ErrorCode.VALIDATION]);
    }
    const member = await this.subjectAssistantRepo.hasAccess(dto.assistantId, owned.value.subjectId);
    if (!member.ok) return member;
    if (!member.value) return Err("Primalac nije asistent ovog predmeta", StatusByCode[ErrorCode.VALIDATION]);
    return this.formBaseRepo.upsertShare(formId, dto.assistantId, dto.permission, ownerId);
  }

  async unshare(formId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> {
    const owned = await this.loadOwnedForm(formId, ownerId);
    if (!owned.ok) return owned;
    return this.formBaseRepo.removeShare(formId, targetAssistantId);
  }
}