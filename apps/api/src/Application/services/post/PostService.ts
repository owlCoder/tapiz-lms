import type { IPostService } from "../../../Domain/services/post/IPostService";
import type { Result } from "../../../shared/result";
import type { Post } from "../../../Domain/models/Post";
import type { PostAttachment } from "../../../Domain/models/PostAttachment";
import type { PostDetailDto } from "../../../Domain/dto/posts/PostDetailDto";
import type { PostPage } from "../../../Domain/repositories/post/IPostRepository";
import type { CreatePostDto } from "../../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../../Domain/dto/posts/UpdatePostDto";
import type { IPostBaseService } from "../../../Domain/services/post/IPostBaseService";
import type { IPostAttachmentService } from "../../../Domain/services/post/IPostAttachmentService";

export class PostService implements IPostService {
  constructor(
    private readonly base: IPostBaseService,
    private readonly attachment: IPostAttachmentService,
  ) {}

  getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>> { return this.base.getBySubject(subjectId, publishedOnly, page, limit); }
  getById(id: number): Promise<Result<PostDetailDto>> { return this.base.getById(id); }
  create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> { return this.base.create(assistantId, subjectId, dto); }
  update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>> { return this.base.update(assistantId, id, dto); }
  delete(assistantId: number, id: number): Promise<Result<void>> { return this.base.delete(assistantId, id); }
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> { return this.base.schedule(assistantId, id, publishAt, notifyOnPublish, publishToAllGroups); }

  uploadAttachment(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>> { return this.attachment.upload(assistantId, postId, fileName, mimeType, buffer); }
  deleteAttachment(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>> { return this.attachment.delete(assistantId, postId, attachmentId); }
  getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>> { return this.attachment.getDownloadUrl(attachmentId); }
}
