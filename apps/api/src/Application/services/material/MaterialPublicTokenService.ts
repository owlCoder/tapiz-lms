import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { IMaterialPublicTokenRepository } from "../../../Domain/repositories/material/IMaterialPublicTokenRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IMaterialPublicTokenService, PublicTokenDto, PublicMaterialDto } from "../../../Domain/services/material/IMaterialPublicTokenService";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class MaterialPublicTokenService implements IMaterialPublicTokenService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly attachmentRepo: IMaterialAttachmentRepository,
    private readonly tokenRepo: IMaterialPublicTokenRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
  ) {}

  async createToken(assistantId: number, materialId: number, expiresAt: Date | null): Promise<Result<PublicTokenDto>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const result = await this.tokenRepo.upsert(materialId, expiresAt);
    if (!result.ok) return result;
    return Ok({ token: result.value.token, expiresAt: result.value.expires_at });
  }

  async getToken(assistantId: number, materialId: number): Promise<Result<PublicTokenDto | null>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const result = await this.tokenRepo.findByMaterialId(materialId);
    if (!result.ok) return result;
    if (!result.value) return Ok(null);
    return Ok({ token: result.value.token, expiresAt: result.value.expires_at });
  }

  async revokeToken(assistantId: number, materialId: number): Promise<Result<void>> {
    const ownerResult = await this.materialRepo.isOwner(materialId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    return this.tokenRepo.deleteByMaterialId(materialId);
  }

  async getPublicMaterial(token: string): Promise<Result<PublicMaterialDto>> {
    const tokenResult = await this.tokenRepo.findByToken(token);
    if (!tokenResult.ok) return tokenResult;
    if (!tokenResult.value) return Err("Link ne postoji", StatusByCode[ErrorCode.NOT_FOUND]);

    if (tokenResult.value.expires_at && tokenResult.value.expires_at < new Date()) {
      return Err("TOKEN_EXPIRED", 410);
    }

    const materialResult = await this.materialRepo.findById(tokenResult.value.material_id);
    if (!materialResult.ok) return materialResult;
    if (!materialResult.value) return Err("Materijal nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const attachmentsResult = await this.attachmentRepo.findByMaterial(tokenResult.value.material_id);
    if (!attachmentsResult.ok) return attachmentsResult;

    const attachmentsWithUrls = await Promise.all(
      attachmentsResult.value.map(async (att) => {
        try {
          const url = await this.storage.getDownloadUrl(att.fileId);
          return { ...att, downloadUrl: url };
        } catch (e) {
          this.logger.warn("[MaterialPublicTokenService] getDownloadUrl failed for attachment", { fileId: att.fileId, error: e });
          return { ...att, downloadUrl: null };
        }
      })
    );

    return Ok({
      id: materialResult.value.id,
      title: materialResult.value.title,
      description: materialResult.value.description,
      folder: materialResult.value.folder,
      attachments: attachmentsWithUrls,
    });
  }
}
