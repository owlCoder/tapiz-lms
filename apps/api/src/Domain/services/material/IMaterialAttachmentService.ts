import type { Result } from "../../../shared/result";
import type { MaterialAttachment } from "../../models/MaterialAttachment";

export interface IMaterialAttachmentService {
  upload(assistantId: number, materialId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<MaterialAttachment>>;
  delete(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>>;
  getDownloadUrl(attachmentId: number): Promise<Result<string>>;
  /** Best-effort storage cleanup for every attachment of a material — call before deleting the material row (DB cascade removes attachment rows, so storage files must be cleaned up first). */
  deleteAllForMaterial(materialId: number): Promise<void>;
}
