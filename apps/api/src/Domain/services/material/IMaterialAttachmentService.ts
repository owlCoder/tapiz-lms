import type { Result } from "../../../shared/result";
import type { MaterialAttachment } from "../../models/MaterialAttachment";
import type { MaterialCaller } from "./IMaterialBaseService";

export interface IMaterialAttachmentService {
  upload(assistantId: number, materialId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<MaterialAttachment>>;
  delete(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>>;
  /**
   * A signed download link for an attachment.
   *
   * Takes the caller because the URL it returns is credential-free once minted: anyone holding it
   * can fetch the file, so the read check has to happen before it is issued.
   */
  getDownloadUrl(attachmentId: number, caller: MaterialCaller): Promise<Result<string>>;
  /** Best-effort storage cleanup for every attachment of a material — call before deleting the material row (DB cascade removes attachment rows, so storage files must be cleaned up first). */
  deleteAllForMaterial(materialId: number): Promise<Result<void>>;
}
