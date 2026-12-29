import type { SubjectCaller } from "../../../Application/services/shared/SubjectAccessGuard";
import type { Result } from "../../../shared/result";
import type { PostAttachment } from "../../models/PostAttachment";

export interface IPostAttachmentService {
  upload(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>>;
  delete(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>>;
  getDownloadUrl(attachmentId: number, caller: SubjectCaller): Promise<Result<string>>;
  /**
   * Reads which files a post holds, before the DB cascade removes the attachment rows, and returns
   * the storage cleanup. Run it only after the post row is really gone: the delete query is what
   * decides whether the caller may remove it.
   */
  prepareFileCleanup(postId: number): Promise<Result<() => Promise<void>>>;
}
