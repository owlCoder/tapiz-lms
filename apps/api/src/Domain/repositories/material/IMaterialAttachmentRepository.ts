import type { Result } from "../../../shared/result";
import type { MaterialAttachment } from "../../models/MaterialAttachment";
import type { MaterialAttachmentDto } from "../../dto/materials/MaterialAttachmentDto";

export interface IMaterialAttachmentRepository {
  findByMaterial(materialId: number): Promise<Result<MaterialAttachmentDto[]>>;
  findById(id: number): Promise<Result<MaterialAttachmentDto | null>>;
  create(materialId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<MaterialAttachment>>;
  delete(id: number, materialId: number): Promise<Result<boolean>>;
}
