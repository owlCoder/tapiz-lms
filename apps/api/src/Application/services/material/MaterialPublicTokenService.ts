import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { IMaterialPublicTokenRepository } from "../../../Domain/repositories/material/IMaterialPublicTokenRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IMaterialPublicTokenService, PublicTokenDto, PublicMaterialDto } from "../../../Domain/services/material/IMaterialPublicTokenService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Domain/ports/fileStorageErrors";
import { refusalCode } from "../storage/storageRefusal";

export class MaterialPublicTokenService implements IMaterialPublicTokenService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly attachmentRepo: IMaterialAttachmentRepository,
    private readonly tokenRepo: IMaterialPublicTokenRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
    private readonly scopeResolver: SubjectScopeResolver,
  ) {}

  async createToken(assistantId: number, materialId: number, expiresAt: Date | null): Promise<Result<PublicTokenDto>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);

    const result = await this.tokenRepo.upsert(materialId, expiresAt);
    if (!result.ok) return result;
    return Ok({ token: result.value.token, expiresAt: result.value.expires_at });
  }

  async getToken(assistantId: number, materialId: number): Promise<Result<PublicTokenDto | null>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);

    const result = await this.tokenRepo.findByMaterialId(materialId);
    if (!result.ok) return result;
    if (!result.value) return Ok(null);
    return Ok({ token: result.value.token, expiresAt: result.value.expires_at });
  }

  async revokeToken(assistantId: number, materialId: number): Promise<Result<void>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);

    return this.tokenRepo.deleteByMaterialId(materialId);
  }

  async getPublicMaterial(token: string): Promise<Result<PublicMaterialDto>> {
    const materialCtx = await this.resolvePublicMaterialContext(token);
    if (!materialCtx.ok) return materialCtx;

    const { material, attachments } = materialCtx.value;

    // downloadUrl is only used by the UI as a truthiness check — the actual
    // download is served through the public proxy route (/:token/attachments/:id/download).
    // We do not call storage.getDownloadUrl here to avoid an unnecessary round-trip
    // that required the storage API key and caused 401s on the public material page.
    const attachmentsWithUrls = attachments.map((att) => ({
      ...att,
      downloadUrl: att.fileId ? "available" : null,
    }));

    return Ok({
      id: material.id,
      title: material.title,
      description: material.description,
      folder: material.folder,
      attachments: attachmentsWithUrls,
    });
  }

  async downloadPublicAttachment(token: string, attachmentId: number, ifNoneMatch?: string) {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);
    const materialCtx = await this.resolvePublicMaterialContext(token);
    if (!materialCtx.ok) return materialCtx;

    const attachment = materialCtx.value.attachments.find((item) => item.id === attachmentId);
    if (!attachment) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const scope = await this.scopeResolver.resolveSubjectScope(materialCtx.value.material.subject_id);

    try {
      return Ok(await this.storage.download(attachment.fileId, scope, ifNoneMatch));
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      // The record stays: a missing object may come back (restored bucket, new key), a row cannot.
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[MaterialPublicTokenService.downloadPublicAttachment] storage error", {
        attachmentId,
        fileId: attachment.fileId,
        error: e,
      });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  private async resolvePublicMaterialContext(token: string) {
    const tokenResult = await this.tokenRepo.findByToken(token);
    if (!tokenResult.ok) return tokenResult;
    if (!tokenResult.value) return ErrCode(MessageCode.LINK_NOT_FOUND);

    if (tokenResult.value.expires_at && tokenResult.value.expires_at < new Date()) {
      return ErrCode(MessageCode.TOKEN_EXPIRED);
    }

    const materialResult = await this.materialRepo.findById(tokenResult.value.material_id);
    if (!materialResult.ok) return materialResult;
    if (!materialResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND);

    const attachmentsResult = await this.attachmentRepo.findByMaterial(tokenResult.value.material_id);
    if (!attachmentsResult.ok) return attachmentsResult;

    return Ok({
      material: materialResult.value,
      attachments: attachmentsResult.value,
    });
  }
}
