import type { Result } from "../../../shared/result";
import type { MaterialAttachment } from "../../models/MaterialAttachment";

export interface IMaterialAttachmentService {
  upload(assistantId: number, materialId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<MaterialAttachment>>;
  delete(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>>;
  getDownloadUrl(attachmentId: number): Promise<Result<string>>;
}
