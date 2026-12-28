import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { MAX_ATTACHMENT_SIZE, ALLOWED_ATTACHMENT_MIME_TYPES } from "../../../shared/fileUpload";
import { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IMaterialAttachmentService } from "../../../Domain/services/material/IMaterialAttachmentService";
import type { IMaterialSubjectAccess, MaterialCaller } from "../../../Domain/services/material/IMaterialBaseService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Domain/ports/fileStorageErrors";
import { refusalCode } from "../storage/storageRefusal";

export class MaterialAttachmentService implements IMaterialAttachmentService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly attachmentRepo: IMaterialAttachmentRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly subjectAccess: IMaterialSubjectAccess,
  ) {}

  async upload(
    assistantId: number,
    materialId: number,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<Result<MaterialAttachment>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    if (buffer.byteLength > MAX_ATTACHMENT_SIZE) {
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: 10 });
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
      return ErrCode(MessageCode.INVALID_FILE_TYPE);
    }

    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);

    const materialResult = await this.materialRepo.findById(materialId);
    if (!materialResult.ok) return materialResult;
    if (!materialResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);

    const scope = await this.scopeResolver.resolveSubjectScope(materialResult.value.subject_id);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, scope, `assistant:${assistantId}`, `materials/${materialId}`, true);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[MaterialAttachmentService.upload] storage error", { materialId, fileName, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    return this.attachmentRepo.create(materialId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async prepareFileCleanup(materialId: number): Promise<Result<() => Promise<void>>> {
    const nothing = async () => {};
    const result = await this.attachmentRepo.findByMaterial(materialId);
    if (this.storage.disabled) {
      // Deleting the material would take the attachment records with it.
      if (!result.ok) return result;
      return result.value.length > 0 ? ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE) : Ok(nothing);
    }
    if (!result.ok || result.value.length === 0) return Ok(nothing);
    const materialResult = await this.materialRepo.findById(materialId);
    if (!materialResult.ok || !materialResult.value) return Ok(nothing);
    const scope = await this.scopeResolver.resolveSubjectScope(materialResult.value.subject_id);
    const files = result.value;
    return Ok(async () => {
      await Promise.allSettled(files.map((a) => this.storage.delete(a.fileId, scope)));
    });
  }

  async delete(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);

    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    if (attachResult.value.material_id !== materialId) return ErrCode(MessageCode.FILE_WRONG_MATERIAL);

    const materialResult = await this.materialRepo.findById(materialId);
    if (!materialResult.ok) return materialResult;
    if (!materialResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);
    const scope = await this.scopeResolver.resolveSubjectScope(materialResult.value.subject_id);

    try {
      await this.storage.delete(attachResult.value.fileId, scope);
    } catch (e) {
      this.logger.warn("[MaterialAttachmentService.delete] storage delete failed (best-effort)", { attachmentId, fileId: attachResult.value.fileId, error: e });
    }

    const deleteResult = await this.attachmentRepo.delete(attachmentId, materialId);
    if (!deleteResult.ok) return deleteResult;
    return Ok(undefined);
  }

  async getDownloadUrl(attachmentId: number, caller: MaterialCaller): Promise<Result<string>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const materialResult = await this.materialRepo.findById(attachResult.value.material_id);
    if (!materialResult.ok) return materialResult;
    if (!materialResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    // The URL this returns is a signed, credential-free link to the file itself: whoever holds it
    // can fetch the document. Authorization therefore has to happen here, before it is minted,
    // and it is the same question the listing asks — may this caller read this subject.
    const readable = await this.subjectAccess.assertSubjectReadable(materialResult.value.subject_id, caller);
    if (!readable.ok) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const scope = await this.scopeResolver.resolveSubjectScope(materialResult.value.subject_id);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId, scope);
      return Ok(url);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      // The record stays: a missing object may come back (restored bucket, new key), a row cannot.
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[MaterialAttachmentService.getDownloadUrl] storage error", { attachmentId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }
}
