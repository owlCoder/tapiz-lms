import { createHash } from "node:crypto";
import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { SubjectAccessGuard } from "../shared/SubjectAccessGuard";
import { hasVisibilityStarted } from "../../../shared/visibility";
import type { SubmissionFile } from "../../../Domain/models/attendance/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type {
  SubmissionDto,
  MySubmissionDto,
  GradeSubmissionDto,
  UngradedSubmissionDto,
  DuplicateGroupDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Domain/ports/fileStorageErrors";
import { refusalCode } from "../storage/storageRefusal";

export class SubmissionGradingService implements ISubmissionGradingService {
  constructor(
    private readonly repo: IPracticalActivityRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly access: SubjectAccessGuard,
  ) {}

  async uploadSubmissionFile(
    studentId: number, activityId: number,
    fileName: string, mimeType: string, buffer: Buffer,
  ): Promise<Result<SubmissionFile>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND);

    const activity = activityResult.value;
    const now = new Date();

    const allowed = await this.access.ensure(activity.subject_id, { id: studentId, role: "student" });
    if (!allowed.ok) return allowed;
    if (!hasVisibilityStarted(activity.visibleFrom, now)) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND);

    if (activity.uploadsOpenAt && now < activity.uploadsOpenAt)
      return ErrCode(MessageCode.UPLOAD_NOT_OPEN);
    if (activity.uploadsCloseAt && now > activity.uploadsCloseAt)
      return ErrCode(MessageCode.UPLOAD_CLOSED);

    const maxBytes = activity.maxFileSizeMb * 1024 * 1024;
    if (buffer.byteLength > maxBytes)
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: activity.maxFileSizeMb });

    if (activity.allowedMimeTypes.length > 0 && !activity.allowedMimeTypes.includes(mimeType))
      return ErrCode(MessageCode.INVALID_FILE_TYPE);

    const submissionResult = await this.repo.findOrCreateSubmission(activityId, studentId);
    if (!submissionResult.ok) return submissionResult;

    const scope = await this.scopeResolver.resolveSubjectScope(activity.subject_id);

    // Hashed here (not in storage) so the "AntiCheat" duplicate check stays LMS-side —
    // computed over the raw bytes before upload, cheap (single pass, buffer already in memory).
    const contentHash = createHash("sha256").update(buffer).digest("hex");

    let uploaded;
    try {
      // Submission files are student work — private (only presigned URL, not
      // public), unlike post/material/activity attachments (assistant-authored,
      // intentionally public within the subject).
      uploaded = await this.storage.upload(fileName, mimeType, buffer, scope, `student:${studentId}`, `submissions/${activityId}/${studentId}`, false);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[SubmissionGradingService.uploadSubmissionFile] storage error", { activityId, studentId, fileName, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    return this.repo.addSubmissionFile(submissionResult.value.id, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size, contentHash);
  }

  async deleteSubmissionFile(studentId: number, activityId: number, fileId: number): Promise<Result<void>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND);

    const activity = activityResult.value;
    const now = new Date();
    if (activity.uploadsCloseAt && now > activity.uploadsCloseAt)
      return ErrCode(MessageCode.UPLOAD_CLOSED_CANNOT_DELETE);

    const submissionResult = await this.repo.findSubmission(activityId, studentId);
    if (!submissionResult.ok) return submissionResult;
    if (!submissionResult.value) return ErrCode(MessageCode.NO_SUBMISSION_FOR_ACTIVITY);

    const fileResult = await this.repo.findSubmissionFile(fileId);
    if (!fileResult.ok) return fileResult;
    if (!fileResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    if (fileResult.value.submission_id !== submissionResult.value.id)
      return ErrCode(MessageCode.FILE_WRONG_SUBMISSION);

    const scope = await this.scopeResolver.resolveSubjectScope(activity.subject_id);

    try { await this.storage.delete(fileResult.value.fileId, scope); } catch (e) {
      this.logger.warn("[SubmissionGradingService.deleteSubmissionFile] storage delete failed (best-effort)", { fileId, error: e });
    }

    return this.repo.deleteSubmissionFile(fileId, submissionResult.value.id);
  }

  async getSubmissionFileDownloadUrl(
    fileId: number, requesterId: number, requesterRole: "student" | "assistant",
  ): Promise<Result<string>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const fileResult = await this.repo.findSubmissionFile(fileId);
    if (!fileResult.ok) return fileResult;
    if (!fileResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const submResult = await this.repo.findSubmissionById(fileResult.value.submission_id);
    if (!submResult.ok) return submResult;
    if (!submResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    if (requesterRole === "student") {
      if (submResult.value.student_id !== requesterId)
        return ErrCode(MessageCode.ACCESS_DENIED);
    } else {
      const ownerResult = await this.repo.isOwner(submResult.value.activity_id, requesterId);
      if (!ownerResult.ok) return ownerResult;
      if (!ownerResult.value) return ErrCode(MessageCode.ACCESS_DENIED);
    }

    const activityResult = await this.repo.findById(submResult.value.activity_id);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    const scope = await this.scopeResolver.resolveSubjectScope(activityResult.value.subject_id);

    try {
      const url = await this.storage.getDownloadUrl(fileResult.value.fileId, scope);
      return Ok(url);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      // The record stays: a missing object may come back (restored bucket, new key), a row cannot.
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[SubmissionGradingService.getSubmissionFileDownloadUrl] storage error", { fileId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  getMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    return this.repo.findMySubmission(activityId, studentId);
  }

  async getAllSubmissions(assistantId: number, activityId: number): Promise<Result<SubmissionDto[]>> {
    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
    return this.repo.findAllSubmissions(activityId);
  }

  async gradeSubmission(assistantId: number, submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>> {
    const submResult = await this.repo.findSubmissionById(submissionId);
    if (!submResult.ok) return submResult;
    if (!submResult.value) return ErrCode(MessageCode.SUBMISSION_NOT_FOUND);

    const ownerResult = await this.repo.isOwner(submResult.value.activity_id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.ACCESS_DENIED);

    return this.repo.gradeSubmission(submissionId, dto);
  }

  getGradingQueue(assistantId: number): Promise<Result<UngradedSubmissionDto[]>> {
    return this.repo.findUngradedSubmissionsForAssistant(assistantId);
  }

  async getDuplicateGroups(assistantId: number, activityId: number): Promise<Result<DuplicateGroupDto[]>> {
    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);

    const result = await this.repo.findDuplicateGroups(activityId);
    if (!result.ok) return result;
    return Ok(result.value.map(g => ({ files: g.files })));
  }
}
