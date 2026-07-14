import type { Result } from "../../../shared/result";
import type { ConditionalDownloadResult } from "../../ports/IFileStorageProvider";
import type { MaterialAttachmentDto } from "../../dto/materials/MaterialAttachmentDto";

export interface PublicTokenDto {
  token: string;
  expiresAt: Date | null;
}

export interface PublicMaterialDto {
  id: number;
  title: string;
  description: string;
  folder: string;
  attachments: MaterialAttachmentDto[];
}

export interface IMaterialPublicTokenService {
  createToken(assistantId: number, materialId: number, expiresAt: Date | null): Promise<Result<PublicTokenDto>>;
  getToken(assistantId: number, materialId: number): Promise<Result<PublicTokenDto | null>>;
  revokeToken(assistantId: number, materialId: number): Promise<Result<void>>;
  getPublicMaterial(token: string): Promise<Result<PublicMaterialDto>>;
  downloadPublicAttachment(token: string, attachmentId: number, ifNoneMatch?: string): Promise<Result<ConditionalDownloadResult>>;
}
