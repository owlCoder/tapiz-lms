import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { PracticalActivity } from "../../../Domain/models/PracticalActivity";
import type { ActivityAttachment } from "../../../Domain/models/ActivityAttachment";
import type { SubmissionFile } from "../../../Domain/models/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import { MAX_TASK_FILE_SIZE } from "../../../shared/fileUpload";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  SubmissionDto,
  MySubmissionDto,
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
  GradeSubmissionDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class PracticalActivityBaseService implements IPracticalActivityService {
  constructor(
    private readonly repo: IPracticalActivityRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
  ) {}

  getActivities(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>> {
    return this.repo.findBySubject(subjectId, visibleOnly);
  }

  async getActivity(activityId: number): Promise<Result<PracticalActivityDetailDto>> {
    const result = await this.repo.findById(activityId);
    if (!result.ok) return result;
    if (!result.value) return Err("Aktivnost nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async createActivity(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    return this.repo.create(assistantId, subjectId, { ...dto, title: dto.title.trim() });
  }

  async updateActivity(assistantId: number, activityId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.repo.update(activityId, assistantId, dto);
  }

  async deleteActivity(assistantId: number, activityId: number): Promise<Result<void>> {
    // Cleanup attachments from storage
    const attachResult = await this.repo.findAttachmentsByActivity(activityId);
    if (attachResult.ok) {
      await Promise.allSettled(attachResult.value.map(a => this.storage.delete(a.fileId)));
    }

    const result = await this.repo.delete(activityId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }

  async uploadAttachment(
    assistantId: number, activityId: number,
    fileName: string, mimeType: string, buffer: Buffer,
  ): Promise<Result<ActivityAttachment>> {
    if (buffer.byteLength > MAX_TASK_FILE_SIZE) {
      return Err("Fajl ne sme biti veći od 50 MB", StatusByCode[ErrorCode.VALIDATION]);
    }

    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `practical-activities/${activityId}`);
    } catch (e) {
      this.logger.error("[PracticalActivityBaseService.uploadAttachment] storage error", { activityId, fileName, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri upload-u fajla: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }

    return this.repo.addAttachment(activityId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteAttachment(assistantId: number, activityId: number, attachmentId: number): Promise<Result<void>> {
    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const attachResult = await this.repo.findAttachment(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attachResult.value.activity_id !== activityId) return Err("Fajl ne pripada ovoj aktivnosti", StatusByCode[ErrorCode.FORBIDDEN]);

    try { await this.storage.delete(attachResult.value.fileId); } catch (e) {
      this.logger.warn("[PracticalActivityBaseService.deleteAttachment] storage delete failed (best-effort)", { attachmentId, error: e });
    }

    return this.repo.deleteAttachment(attachmentId);
  }

  async getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>> {
    const attachResult = await this.repo.findAttachment(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId);
      return Ok(url);
    } catch (e) {
      this.logger.error("[PracticalActivityBaseService.getAttachmentDownloadUrl] storage error", { attachmentId, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri dobijanju download linka: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async uploadSubmissionFile(
    studentId: number, activityId: number,
    fileName: string, mimeType: string, buffer: Buffer,
  ): Promise<Result<SubmissionFile>> {
    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return Err("Aktivnost nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const activity = activityResult.value;
    const now = new Date();

    if (activity.uploadsOpenAt && now < activity.uploadsOpenAt) {
      return Err("Upload još nije otvoren", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    if (activity.uploadsCloseAt && now > activity.uploadsCloseAt) {
      return Err("Upload je zatvoren", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const maxBytes = activity.maxFileSizeMb * 1024 * 1024;
    if (buffer.byteLength > maxBytes) {
      return Err(`Fajl ne sme biti veći od ${activity.maxFileSizeMb} MB`, StatusByCode[ErrorCode.VALIDATION]);
    }

    if (activity.allowedMimeTypes.length > 0 && !activity.allowedMimeTypes.includes(mimeType)) {
      return Err("Ovaj tip fajla nije dozvoljen", StatusByCode[ErrorCode.VALIDATION]);
    }

    const submissionResult = await this.repo.findOrCreateSubmission(activityId, studentId);
    if (!submissionResult.ok) return submissionResult;

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `submissions/${activityId}/${studentId}`);
    } catch (e) {
      this.logger.error("[PracticalActivityBaseService.uploadSubmissionFile] storage error", { activityId, studentId, fileName, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri upload-u fajla: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }

    return this.repo.addSubmissionFile(submissionResult.value.id, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteSubmissionFile(studentId: number, activityId: number, fileId: number): Promise<Result<void>> {
    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return Err("Aktivnost nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const activity = activityResult.value;
    const now = new Date();
    if (activity.uploadsCloseAt && now > activity.uploadsCloseAt) {
      return Err("Upload je zatvoren, fajlove više nije moguće brisati", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const submissionResult = await this.repo.findSubmission(activityId, studentId);
    if (!submissionResult.ok) return submissionResult;
    if (!submissionResult.value) return Err("Nemate predaju za ovu aktivnost", StatusByCode[ErrorCode.NOT_FOUND]);

    const fileResult = await this.repo.findSubmissionFile(fileId);
    if (!fileResult.ok) return fileResult;
    if (!fileResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (fileResult.value.submission_id !== submissionResult.value.id) {
      return Err("Fajl ne pripada vašoj predaji", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    try { await this.storage.delete(fileResult.value.fileId); } catch (e) {
      this.logger.warn("[PracticalActivityBaseService.deleteSubmissionFile] storage delete failed (best-effort)", { fileId, error: e });
    }

    return this.repo.deleteSubmissionFile(fileId, submissionResult.value.id);
  }

  async getSubmissionFileDownloadUrl(
    fileId: number, requesterId: number, requesterRole: "student" | "assistant",
  ): Promise<Result<string>> {
    const fileResult = await this.repo.findSubmissionFile(fileId);
    if (!fileResult.ok) return fileResult;
    if (!fileResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    if (requesterRole === "student") {
      const submResult = await this.repo.findSubmissionById(fileResult.value.submission_id);
      if (!submResult.ok) return submResult;
      if (!submResult.value || submResult.value.student_id !== requesterId) {
        return Err("Nemate dozvolu za ovaj fajl", StatusByCode[ErrorCode.FORBIDDEN]);
      }
    }

    try {
      const url = await this.storage.getDownloadUrl(fileResult.value.fileId);
      return Ok(url);
    } catch (e) {
      this.logger.error("[PracticalActivityBaseService.getSubmissionFileDownloadUrl] storage error", { fileId, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri dobijanju download linka: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  getMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    return this.repo.findMySubmission(activityId, studentId);
  }

  async getAllSubmissions(assistantId: number, activityId: number): Promise<Result<SubmissionDto[]>> {
    const ownerResult = await this.repo.isOwner(activityId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.repo.findAllSubmissions(activityId);
  }

  async gradeSubmission(assistantId: number, submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>> {
    const submResult = await this.repo.findSubmissionById(submissionId);
    if (!submResult.ok) return submResult;
    if (!submResult.value) return Err("Predaja nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const ownerResult = await this.repo.isOwner(submResult.value.activity_id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Nemate dozvolu za ovu aktivnost", StatusByCode[ErrorCode.FORBIDDEN]);

    return this.repo.gradeSubmission(submissionId, dto);
  }
}
