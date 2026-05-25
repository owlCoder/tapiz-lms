import type { Result } from "@shared/result";
import type { PostAttachment } from "@Domain/models/PostAttachment";
import type { PostAttachmentDto } from "@Domain/dto/posts/PostAttachmentDto";

export interface IPostAttachmentRepository {
  findByPost(postId: number): Promise<Result<PostAttachmentDto[]>>;
  findById(id: number): Promise<Result<PostAttachmentDto | null>>;
  create(postId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<PostAttachment>>;
  delete(id: number, postId: number): Promise<Result<boolean>>;
}
