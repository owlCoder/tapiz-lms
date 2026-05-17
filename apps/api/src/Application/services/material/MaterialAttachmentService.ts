import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
]);

export class MaterialAttachmentService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly attachmentRepo: IMaterialAttachmentRepository,
    private readonly storage: IFileStorageProvider,
  ) {}

  async upload(
    assistantId: number,
    materialId: number,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<Result<MaterialAttachment>> {
    if (buffer.byteLength > MAX_FILE_SIZE) {
      return Err("Fajl ne sme biti veći od 10 MB", StatusByCode[ErrorCode.VALIDATION]);
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return Err("Dozvoljeni formati: PDF, DOC/DOCX, PPT/PPTX, ZIP, TXT", StatusByCode[ErrorCode.VALIDATION]);
    }

    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `materials/${materialId}`);
    } catch (e) {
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
    } catch {
      // best-effort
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
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri dobijanju download linka: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
