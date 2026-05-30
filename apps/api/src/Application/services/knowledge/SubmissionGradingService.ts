import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { SubmissionFile } from "../../../Domain/models/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type {
  SubmissionDto,
  MySubmissionDto,
  GradeSubmissionDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class SubmissionGradingService implements ISubmissionGradingService {
  constructor(
    private readonly repo: IPracticalActivityRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
  ) {}

  async uploadSubmissionFile(
    studentId: number, activityId: number,
    fileName: string, mimeType: string, buffer: Buffer,
  ): Promise<Result<SubmissionFile>> {
    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return Err("Aktivnost nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const activity = activityResult.value;
    const now = new Date();

    if (activity.uploadsOpenAt && now < activity.uploadsOpenAt)
      return Err("Upload još nije otvoren", StatusByCode[ErrorCode.FORBIDDEN]);
    if (activity.uploadsCloseAt && now > activity.uploadsCloseAt)
      return Err("Upload je zatvoren", StatusByCode[ErrorCode.FORBIDDEN]);

    const maxBytes = activity.maxFileSizeMb * 1024 * 1024;
    if (buffer.byteLength > maxBytes)
      return Err(`Fajl ne sme biti veći od ${activity.maxFileSizeMb} MB`, StatusByCode[ErrorCode.VALIDATION]);

    if (activity.allowedMimeTypes.length > 0 && !activity.allowedMimeTypes.includes(mimeType))
      return Err("Ovaj tip fajla nije dozvoljen", StatusByCode[ErrorCode.VALIDATION]);

    const submissionResult = await this.repo.findOrCreateSubmission(activityId, studentId);
    if (!submissionResult.ok) return submissionResult;

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `submissions/${activityId}/${studentId}`, true);
    } catch (e) {
      this.logger.error("[SubmissionGradingService.uploadSubmissionFile] storage error", { activityId, studentId, fileName, error: e });
      return Err("Greška pri upload-u fajla",  StatusByCode[ErrorCode.INTERNAL]);
    }

    return this.repo.addSubmissionFile(submissionResult.value.id, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteSubmissionFile(studentId: number, activityId: number, fileId: number): Promise<Result<void>> {
    const activityResult = await this.repo.findById(activityId);
    if (!activityResult.ok) return activityResult;
    if (!activityResult.value) return Err("Aktivnost nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const activity = activityResult.value;
    const now = new Date();
    if (activity.uploadsCloseAt && now > activity.uploadsCloseAt)
      return Err("Upload je zatvoren, fajlove više nije moguće brisati", StatusByCode[ErrorCode.FORBIDDEN]);

    const submissionResult = await this.repo.findSubmission(activityId, studentId);
    if (!submissionResult.ok) return submissionResult;
    if (!submissionResult.value) return Err("Nemate predaju za ovu aktivnost", StatusByCode[ErrorCode.NOT_FOUND]);

    const fileResult = await this.repo.findSubmissionFile(fileId);
    if (!fileResult.ok) return fileResult;
    if (!fileResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (fileResult.value.submission_id !== submissionResult.value.id)
      return Err("Fajl ne pripada vašoj predaji", StatusByCode[ErrorCode.FORBIDDEN]);

    try { await this.storage.delete(fileResult.value.fileId); } catch (e) {
      this.logger.warn("[SubmissionGradingService.deleteSubmissionFile] storage delete failed (best-effort)", { fileId, error: e });
    }

    return this.repo.deleteSubmissionFile(fileId, submissionResult.value.id);
  }

  async getSubmissionFileDownloadUrl(
    fileId: number, requesterId: number, requesterRole: "student" | "assistant",
  ): Promise<Result<string>> {
    const fileResult = await this.repo.findSubmissionFile(fileId);
    if (!fileResult.ok) return fileResult;
    if (!fileResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const submResult = await this.repo.findSubmissionById(fileResult.value.submission_id);
    if (!submResult.ok) return submResult;
    if (!submResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    if (requesterRole === "student") {
      if (submResult.value.student_id !== requesterId)
        return Err("Nemate dozvolu za ovaj fajl", StatusByCode[ErrorCode.FORBIDDEN]);
    } else {
      const ownerResult = await this.repo.isOwner(submResult.value.activity_id, requesterId);
      if (!ownerResult.ok) return ownerResult;
      if (!ownerResult.value) return Err("Nemate pristup ovom radu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    try {
      const url = await this.storage.getDownloadUrl(fileResult.value.fileId);
      return Ok(url);
    } catch (e) {
      this.logger.error("[SubmissionGradingService.getSubmissionFileDownloadUrl] storage error", { fileId, error: e });
      return Err("Greška pri dobijanju download linka",  StatusByCode[ErrorCode.INTERNAL]);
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
