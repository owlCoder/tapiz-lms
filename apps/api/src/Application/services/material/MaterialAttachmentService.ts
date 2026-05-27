import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { MAX_ATTACHMENT_SIZE, ALLOWED_ATTACHMENT_MIME_TYPES } from "../../../shared/fileUpload";
import { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IMaterialAttachmentService } from "../../../Domain/services/material/IMaterialAttachmentService";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class MaterialAttachmentService implements IMaterialAttachmentService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly attachmentRepo: IMaterialAttachmentRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
  ) {}

  async upload(
    assistantId: number,
    materialId: number,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<Result<MaterialAttachment>> {
    if (buffer.byteLength > MAX_ATTACHMENT_SIZE) {
      return Err("Fajl ne sme biti veći od 10 MB", StatusByCode[ErrorCode.VALIDATION]);
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
      return Err("Dozvoljeni formati: PDF, DOC/DOCX, PPT/PPTX, ZIP, TXT", StatusByCode[ErrorCode.VALIDATION]);
    }

    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `materials/${materialId}`);
    } catch (e) {
      this.logger.error("[MaterialAttachmentService.upload] storage error", { materialId, fileName, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri upload-u fajla: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }

    return this.attachmentRepo.create(materialId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteAllForMaterial(materialId: number): Promise<void> {
    const result = await this.attachmentRepo.findByMaterial(materialId);
    if (!result.ok) return;
    await Promise.allSettled(result.value.map((a) => this.storage.delete(a.fileId)));
  }

  async delete(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attachResult.value.material_id !== materialId) return Err("Fajl ne pripada ovom materijalu", StatusByCode[ErrorCode.FORBIDDEN]);

    try {
      await this.storage.delete(attachResult.value.fileId);
    } catch (e) {
      this.logger.warn("[MaterialAttachmentService.delete] storage delete failed (best-effort)", { attachmentId, fileId: attachResult.value.fileId, error: e });
    }

    const deleteResult = await this.attachmentRepo.delete(attachmentId, materialId);
    if (!deleteResult.ok) return deleteResult;
    return Ok(undefined);
  }

  async getDownloadUrl(attachmentId: number): Promise<Result<string>> {
    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId);
      return Ok(url);
    } catch (e) {
      this.logger.error("[MaterialAttachmentService.getDownloadUrl] storage error", { attachmentId, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri dobijanju download linka: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
