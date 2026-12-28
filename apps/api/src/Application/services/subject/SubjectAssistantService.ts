import { ISubjectAssistantService } from "../../../Domain/services/subject/ISubjectAssistantService";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Subject } from "../../../Domain/models/Subject";
import { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";
import type { SubjectStorageUsageDto } from "../../../Domain/dto/subject/SubjectStorageUsageDto";
import type { UserRole } from "../../../Domain/types";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import type { HttpStorageUsageClient } from "../../../Infrastructure/storage/HttpStorageUsageClient";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";

export class SubjectAssistantService implements ISubjectAssistantService {
  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly subjectRepo: ISubjectBaseRepository,
    private readonly storageUsageClient: HttpStorageUsageClient,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly logger: ILogger,
  ) {}

  async getMySubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectAssistantRepo.findSubjectsByAssistant(assistantId);
  }

  async getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return this.subjectAssistantRepo.findBySubject(subjectId);
  }

  async addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (subjectResult.value.assistant.id !== ownerId) return ErrCode(MessageCode.ONLY_OWNER_CAN_ADD_ASSISTANTS);
    const result = await this.subjectAssistantRepo.assign(subjectId, assistantId);
    if (!result.ok) return result;
    await invalidate(cacheKey("subjects", "assistant", assistantId));
    return Ok(undefined);
  }

  async removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (subjectResult.value.assistant.id !== ownerId) return ErrCode(MessageCode.ONLY_OWNER_CAN_REMOVE_ASSISTANTS);
    if (targetAssistantId === ownerId) return ErrCode(MessageCode.CANNOT_REMOVE_SELF_AS_OWNER);
    const result = await this.subjectAssistantRepo.unassign(subjectId, targetAssistantId);
    if (result.ok) await invalidate(cacheKey("subjects", "assistant", targetAssistantId));
    return result;
  }

  async getStorageUsage(requesterId: number, requesterRole: UserRole, subjectId: number): Promise<Result<SubjectStorageUsageDto>> {
    if (requesterRole !== "super_admin") {
      const accessResult = await this.subjectAssistantRepo.hasAccess(requesterId, subjectId);
      if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    }

    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);

    if (this.storageUsageClient.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);
    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);
    try {
      const usage = await this.storageUsageClient.getUsage(scope);
      return Ok(usage);
    } catch (e) {
      this.logger.error("[SubjectAssistantService.getStorageUsage] storage error", { subjectId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }
}
