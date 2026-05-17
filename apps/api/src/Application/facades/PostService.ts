import type { Result } from "../../shared/result";
import type { Post } from "../../Domain/models/Post";
import type { PostAttachment } from "../../Domain/models/PostAttachment";
import type { PostDetailDto } from "../../Domain/dto/posts/PostDetailDto";
import type { PostPage } from "../../Domain/repositories/post/IPostRepository";
import type { CreatePostDto } from "../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../Domain/dto/posts/UpdatePostDto";
import type { IPostService } from "../../Domain/services/facades/IPostService";
import type { PostBaseService } from "../services/post/PostBaseService";
import type { PostAttachmentService } from "../services/post/PostAttachmentService";

export class PostServiceFacade implements IPostService {
  constructor(
    private readonly base: PostBaseService,
    private readonly attachment: PostAttachmentService,
  ) {}

  getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>> {
    return this.base.getBySubject(subjectId, publishedOnly, page, limit);
  }

  getById(id: number): Promise<Result<PostDetailDto>> {
    return this.base.getById(id);
  }

  create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> {
    return this.base.create(assistantId, subjectId, dto);
  }

  update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>> {
    return this.base.update(assistantId, id, dto);
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    await this.attachment.deleteAllForPost(id);
    return this.base.delete(assistantId, id);
  }

  uploadAttachment(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>> {
    return this.attachment.upload(assistantId, postId, fileName, mimeType, buffer);
  }

  deleteAttachment(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>> {
    return this.attachment.delete(assistantId, postId, attachmentId);
  }

  getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>> {
    return this.attachment.getDownloadUrl(attachmentId);
  }
}
