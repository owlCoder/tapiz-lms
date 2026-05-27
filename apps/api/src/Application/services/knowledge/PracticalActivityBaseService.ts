import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { PracticalActivity } from "../../../Domain/models/PracticalActivity";
import type { ActivityAttachment } from "../../../Domain/models/ActivityAttachment";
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

}
