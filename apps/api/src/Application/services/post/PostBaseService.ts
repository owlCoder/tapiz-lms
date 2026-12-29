import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { Post } from "../../../Domain/models/Post";
import type { PostDetailDto } from "../../../Domain/dto/posts/PostDetailDto";
import type { PostPage } from "../../../Domain/repositories/post/IPostRepository";
import type { CreatePostDto } from "../../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../../Domain/dto/posts/UpdatePostDto";
import type { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import type { IPostBaseService } from "../../../Domain/services/post/IPostBaseService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";

import type { SubjectAccessGuard, SubjectCaller } from "../shared/SubjectAccessGuard";
import { isVisibleNow } from "../../../shared/visibility";

export class PostBaseService implements IPostBaseService {
  constructor(
    private readonly postRepo: IPostRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly access: SubjectAccessGuard,
  ) {}

  async getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number, requesterStudentId: number | null, caller: SubjectCaller): Promise<Result<PostPage>> {
    const allowed = await this.access.ensure(subjectId, caller);
    if (!allowed.ok) return allowed;
    return this.postRepo.findBySubject(subjectId, publishedOnly, page, limit, requesterStudentId);
  }

  async getById(id: number, requesterStudentId: number | null, caller: SubjectCaller): Promise<Result<PostDetailDto>> {
    const result = await this.postRepo.findById(id, requesterStudentId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.POST_NOT_FOUND);
    const allowed = await this.access.ensure(result.value.subject_id, caller);
    if (!allowed.ok) return allowed;
    // A student gets what the listing shows them: no drafts and nothing scheduled or expired.
    if (caller.role === "student" && !(result.value.isPublished && isVisibleNow(result.value.publishAt, result.value.expiresAt))) {
      return ErrCode(MessageCode.POST_NOT_FOUND);
    }
    return Ok(result.value);
  }

  async votePoll(studentId: number, postId: number, optionId: number): Promise<Result<void>> {
    const post = await this.getById(postId, studentId, { id: studentId, role: "student" });
    if (!post.ok) return post;
    return this.postRepo.votePoll(postId, studentId, optionId);
  }

  async create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> {
    if (dto.publishAt && dto.expiresAt && dto.expiresAt <= dto.publishAt) {
      return ErrCode(MessageCode.EXPIRY_BEFORE_PUBLISH);
    }
    if (dto.pollOptions && dto.pollOptions.length < 2) {
      return ErrCode(MessageCode.POLL_OPTION_INVALID);
    }

    // `subjectId` is a URL param; without this an assistant could post into any subject in
    // any faculty, and a published post notifies that subject's enrolled students.
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    return this.postRepo.create(assistantId, subjectId, {
      title:              dto.title.trim(),
      content:            dto.content.trim(),
      isPublished:        dto.isPublished        ?? false,
      publishAt:          dto.publishAt          ?? null,
      expiresAt:          dto.expiresAt          ?? null,
      lockAfter:          dto.lockAfter          ?? null,
      notifyOnPublish:    dto.notifyOnPublish    ?? false,
      publishToAllGroups: dto.publishToAllGroups ?? false,
      pollOptions:        dto.pollOptions?.map(o => ({ label: o.label.trim() })),
      pollClosesAt:       dto.pollClosesAt ?? null,
    });
  }

  async update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>> {
    const ownerResult = await this.postRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
    const currentResult = await this.postRepo.findById(id, null);
    if (!currentResult.ok) return currentResult;
    if (!currentResult.value) return ErrCode(MessageCode.POST_NOT_FOUND);

    const patch: UpdatePostDto = {};
    if (dto.title              !== undefined) patch.title              = dto.title.trim();
    if (dto.content            !== undefined) patch.content            = dto.content.trim();
    if (dto.isPublished        !== undefined) patch.isPublished        = dto.isPublished;
    if (dto.publishAt          !== undefined) patch.publishAt          = dto.publishAt;
    if (dto.expiresAt          !== undefined) patch.expiresAt          = dto.expiresAt;
    if (dto.lockAfter          !== undefined) patch.lockAfter          = dto.lockAfter;
    if (dto.notifyOnPublish    !== undefined) patch.notifyOnPublish    = dto.notifyOnPublish;
    if (dto.publishToAllGroups !== undefined) patch.publishToAllGroups = dto.publishToAllGroups;
    // Repository turns this into a server-side `pinnedAt` stamp — the client never supplies the
    // timestamp itself, so it can't forge its position in the pinned group.
    if (dto.pinned             !== undefined) patch.pinned             = dto.pinned;

    const nextPublishAt = patch.publishAt !== undefined ? patch.publishAt : currentResult.value.publishAt;
    const nextExpiresAt = patch.expiresAt !== undefined ? patch.expiresAt : currentResult.value.expiresAt;
    if (nextPublishAt && nextExpiresAt && nextExpiresAt <= nextPublishAt) {
      return ErrCode(MessageCode.EXPIRY_BEFORE_PUBLISH);
    }

    return this.postRepo.update(id, assistantId, patch);
  }

  async schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> {
    const ownerResult = await this.postRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
    return this.postRepo.schedule(id, assistantId, publishAt, notifyOnPublish, publishToAllGroups);
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const result = await this.postRepo.delete(id, assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }
}
