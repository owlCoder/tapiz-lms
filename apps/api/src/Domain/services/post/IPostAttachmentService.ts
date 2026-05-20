import type { Result } from "../../../shared/result";
import type { PostAttachment } from "../../models/PostAttachment";

export interface IPostAttachmentService {
  upload(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>>;
  delete(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>>;
  getDownloadUrl(attachmentId: number): Promise<Result<string>>;
}
