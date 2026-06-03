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
import type { INotificationBaseService } from "../../../Domain/services/notification/INotificationBaseService";
import type { ActivityLogService } from "../activityLog/ActivityLogService";

function isVisibleNow(publishAt: Date | null, expiresAt: Date | null): boolean {
  const now = new Date();
  return (!publishAt || publishAt <= now) && (!expiresAt || expiresAt > now);
}

export class PostService implements IPostService {
  constructor(
    private readonly base: IPostBaseService,
    private readonly attachment: IPostAttachmentService,
    private readonly notificationSvc?: INotificationBaseService,
    private readonly activityLog?: ActivityLogService,
  ) {}

  getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>> { return this.base.getBySubject(subjectId, publishedOnly, page, limit); }
  getById(id: number): Promise<Result<PostDetailDto>> { return this.base.getById(id); }

  async create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> {
    const result = await this.base.create(assistantId, subjectId, dto);
    if (result.ok) {
      const p = result.value;
      const visible = p.isPublished && isVisibleNow(p.publishAt, p.expiresAt);
      this.activityLog?.log({ assistantId, subjectId: p.subject_id, entity: "post", action: visible ? "published" : "created", entityId: p.id, entityTitle: p.title }).catch(() => {});
      if (visible && p.notifyOnPublish && this.notificationSvc) {
        this.notificationSvc.send(assistantId, { subjectId: p.subject_id, message: `Nova objava: ${p.title}` }).catch(() => {});
      }
    }
    return result;
  }

  async update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>> {
    const result = await this.base.update(assistantId, id, dto);
    if (result.ok) {
      const p = result.value;
      const visible = p.isPublished && isVisibleNow(p.publishAt, p.expiresAt);
      const action = dto.isPublished === false ? "unpublished" : dto.isPublished === true && visible ? "published" : "updated";
      this.activityLog?.log({ assistantId, subjectId: p.subject_id, entity: "post", action, entityId: p.id, entityTitle: p.title }).catch(() => {});
      if (dto.isPublished === true && visible && p.notifyOnPublish && this.notificationSvc) {
        this.notificationSvc.send(assistantId, { subjectId: p.subject_id, message: `Nova objava: ${p.title}` }).catch(() => {});
      }
    }
    return result;
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const result = await this.base.delete(assistantId, id);
    if (result.ok) {
      this.activityLog?.log({ assistantId, entity: "post", action: "deleted", entityId: id }).catch(() => {});
    }
    return result;
  }
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> { return this.base.schedule(assistantId, id, publishAt, notifyOnPublish, publishToAllGroups); }

  uploadAttachment(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>> { return this.attachment.upload(assistantId, postId, fileName, mimeType, buffer); }
  deleteAttachment(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>> { return this.attachment.delete(assistantId, postId, attachmentId); }
  getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>> { return this.attachment.getDownloadUrl(attachmentId); }
}
