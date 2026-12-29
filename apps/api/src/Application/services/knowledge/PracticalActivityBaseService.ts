import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { PracticalActivity } from "../../../Domain/models/attendance/PracticalActivity";
import type { ActivityAttachment } from "../../../Domain/models/attendance/ActivityAttachment";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import { MAX_TASK_FILE_SIZE } from "../../../shared/fileUpload";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Domain/ports/fileStorageErrors";
import type { SubjectAccessGuard, SubjectCaller } from "../shared/SubjectAccessGuard";
import { assertColumnInSubject } from "../shared/assertColumnInSubject";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { hasVisibilityStarted } from "../../../shared/visibility";
import { refusalCode } from "../storage/storageRefusal";

export class PracticalActivityBaseService implements IPracticalActivityService {
  constructor(
    private readonly repo: IPracticalActivityRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly access: SubjectAccessGuard,
    private readonly scoreColumnRepo: IScoreColumnRepository,
  ) {}

  async getActivities(subjectId: number, visibleOnly: boolean, caller: SubjectCaller): Promise<Result<PracticalActivitySummaryDto[]>> {
    const allowed = await this.access.ensure(subjectId, caller);
    if (!allowed.ok) return allowed;
    return this.repo.findBySubject(subjectId, visibleOnly);
  }

  async getActivity(activityId: number, caller: SubjectCaller): Promise<Result<PracticalActivityDetailDto>> {
    const result = await this.repo.findById(activityId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND);
    const allowed = await this.access.ensure(result.value.subject_id, caller);
    if (!allowed.ok) return allowed;
    // A task that has not opened yet must not be readable by guessing its id.
    if (caller.role === "student" && !hasVisibilityStarted(result.value.visibleFrom, new Date())) {
      return ErrCode(MessageCode.ACTIVITY_NOT_FOUND);
    }
    return Ok(result.value);
  }

  async createActivity(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    const allowed = await this.access.ensure(subjectId, { id: assistantId, role: "assistant" });
    if (!allowed.ok) return allowed;
    if (dto.scoreColumnId) {
      const column = await assertColumnInSubject(this.scoreColumnRepo, subjectId, dto.scoreColumnId);
      if (!column.ok) return column;
    }
    return this.repo.create(assistantId, subjectId, { ...dto, title: dto.title.trim() });
  }

  async updateActivity(assistantId: number, activityId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
    if (dto.scoreColumnId) {
      const activity = await this.repo.findById(activityId);
      if (!activity.ok) return activity;
      if (!activity.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND);
      // Only a new link is checked, so editing an older activity that already carries one still saves.
      if (dto.scoreColumnId !== activity.value.scoreColumnId) {
        const column = await assertColumnInSubject(this.scoreColumnRepo, activity.value.subject_id, dto.scoreColumnId);
        if (!column.ok) return column;
      }
    }
    return this.repo.update(activityId, assistantId, dto);
  }

  async deleteActivity(assistantId: number, activityId: number): Promise<Result<void>> {
    // The file list (attachments and every student's submission) has to be read before the DB delete,
    // because the cascade removes those rows. The files are removed only once the activity is gone,
    // so a refused delete keeps them.
    const attachResult = await this.repo.findAttachmentsByActivity(activityId);
    const submissionFilesResult = await this.repo.findAllSubmissionFilesByActivity(activityId);
    const fileIds = [
      ...(attachResult.ok ? attachResult.value.map(a => a.fileId) : []),
      ...(submissionFilesResult.ok ? submissionFilesResult.value.map(f => f.fileId) : []),
    ];
    if (this.storage.disabled) {
      // The cascade would delete the file records, the only trace of what students handed in.
      if (!attachResult.ok) return attachResult;
      if (!submissionFilesResult.ok) return submissionFilesResult;
      if (fileIds.length > 0) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);
    }
    // The scope comes from the activity's subject, so it is resolved while the row still exists.
    const activityResult = fileIds.length > 0 ? await this.repo.findById(activityId) : null;
    const scope = activityResult?.ok && activityResult.value
      ? await this.scopeResolver.resolveSubjectScope(activityResult.value.subject_id)
      : null;

    const result = await this.repo.delete(activityId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
    if (scope) await Promise.allSettled(fileIds.map(fileId => this.storage.delete(fileId, scope)));
    return Ok(undefined);
  }

  async uploadAttachment(
    assistantId: number, activityId: number,
    fileName: string, mimeType: string, buffer: Buffer,
  ): Promise<Result<ActivityAttachment>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    if (buffer.byteLength > MAX_TASK_FILE_SIZE) {
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: 50 });
    }

    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);

    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
    const scope = await this.scopeResolver.resolveSubjectScope(activityResult.value.subject_id);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, scope, `assistant:${assistantId}`, `practical-activities/${activityId}`, true);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[PracticalActivityBaseService.uploadAttachment] storage error", { activityId, fileName, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    return this.repo.addAttachment(activityId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteAttachment(assistantId: number, activityId: number, attachmentId: number): Promise<Result<void>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);

    const attachResult = await this.repo.findAttachment(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    if (attachResult.value.activity_id !== activityId) return ErrCode(MessageCode.FILE_WRONG_ACTIVITY);

    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
    const scope = await this.scopeResolver.resolveSubjectScope(activityResult.value.subject_id);

    try { await this.storage.delete(attachResult.value.fileId, scope); } catch (e) {
      this.logger.warn("[PracticalActivityBaseService.deleteAttachment] storage delete failed (best-effort)", { attachmentId, error: e });
    }

    return this.repo.deleteAttachment(attachmentId);
  }

  async getAttachmentDownloadUrl(attachmentId: number, caller: SubjectCaller): Promise<Result<string>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const attachResult = await this.repo.findAttachment(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const activityResult = await this.repo.findById(attachResult.value.activity_id);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    const readable = await this.getActivity(activityResult.value.id, caller);
    if (!readable.ok) return ErrCode(MessageCode.FILE_NOT_FOUND);
    const scope = await this.scopeResolver.resolveSubjectScope(activityResult.value.subject_id);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId, scope);
      return Ok(url);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      // The record stays: a missing object may come back (restored bucket, new key), a row cannot.
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[PracticalActivityBaseService.getAttachmentDownloadUrl] storage error", { attachmentId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

}
