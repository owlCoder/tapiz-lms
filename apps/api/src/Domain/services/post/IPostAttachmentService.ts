import type { Result } from "../../../shared/result";
import type { PostAttachment } from "../../models/PostAttachment";

export interface IPostAttachmentService {
  upload(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>>;
  delete(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>>;
  getDownloadUrl(attachmentId: number): Promise<Result<string>>;
  /** Best-effort storage cleanup for every attachment of a post — call before deleting the post row (DB cascade removes attachment rows, so storage files must be cleaned up first). */
  deleteAllForPost(postId: number): Promise<Result<void>>;
}
