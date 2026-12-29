import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { MAX_ATTACHMENT_SIZE, ALLOWED_ATTACHMENT_MIME_TYPES } from "../../../shared/fileUpload";
import { PostAttachment } from "../../../Domain/models/PostAttachment";
import type { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import type { IPostAttachmentRepository } from "../../../Domain/repositories/post/IPostAttachmentRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IPostAttachmentService } from "../../../Domain/services/post/IPostAttachmentService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Domain/ports/fileStorageErrors";
import { refusalCode } from "../storage/storageRefusal";

import type { SubjectAccessGuard, SubjectCaller } from "../shared/SubjectAccessGuard";
import { isVisibleNow } from "../../../shared/visibility";

export class PostAttachmentService implements IPostAttachmentService {
  constructor(
    private readonly postRepo: IPostRepository,
    private readonly attachmentRepo: IPostAttachmentRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly access: SubjectAccessGuard,
  ) {}

  async upload(
    assistantId: number,
    postId: number,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<Result<PostAttachment>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    if (buffer.byteLength > MAX_ATTACHMENT_SIZE) {
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: 10 });
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
      return ErrCode(MessageCode.INVALID_FILE_TYPE);
    }

    const ownerResult = await this.postRepo.isOwner(postId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);

    const postResult = await this.postRepo.findById(postId, null);
    if (!postResult.ok) return postResult;
    if (!postResult.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);

    const scope = await this.scopeResolver.resolveSubjectScope(postResult.value.subject_id);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, scope, `assistant:${assistantId}`, `posts/${postId}`, true);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[PostAttachmentService.upload] storage error", { postId, fileName, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    return this.attachmentRepo.create(postId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async prepareFileCleanup(postId: number): Promise<Result<() => Promise<void>>> {
    const nothing = async () => {};
    const result = await this.attachmentRepo.findByPost(postId);
    if (this.storage.disabled) {
      // Deleting the post would take the attachment records with it.
      if (!result.ok) return result;
      return result.value.length > 0 ? ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE) : Ok(nothing);
    }
    if (!result.ok || result.value.length === 0) return Ok(nothing);
    const postResult = await this.postRepo.findById(postId, null);
    if (!postResult.ok || !postResult.value) return Ok(nothing);
    const scope = await this.scopeResolver.resolveSubjectScope(postResult.value.subject_id);
    const files = result.value;
    return Ok(async () => {
      await Promise.allSettled(files.map((a) => this.storage.delete(a.fileId, scope)));
    });
  }

  async delete(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const ownerResult = await this.postRepo.isOwner(postId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);

    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    if (attachResult.value.post_id !== postId) return ErrCode(MessageCode.FILE_WRONG_POST);

    const postResult = await this.postRepo.findById(postId, null);
    if (!postResult.ok) return postResult;
    if (!postResult.value) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
    const scope = await this.scopeResolver.resolveSubjectScope(postResult.value.subject_id);

    try {
      await this.storage.delete(attachResult.value.fileId, scope);
    } catch (e) {
      this.logger.warn("[PostAttachmentService.delete] storage delete failed (best-effort)", { attachmentId, fileId: attachResult.value.fileId, error: e });
    }

    const deleteResult = await this.attachmentRepo.delete(attachmentId, postId);
    if (!deleteResult.ok) return deleteResult;
    return Ok(undefined);
  }

  async getDownloadUrl(attachmentId: number, caller: SubjectCaller): Promise<Result<string>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const postResult = await this.postRepo.findById(attachResult.value.post_id, null);
    if (!postResult.ok) return postResult;
    if (!postResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    // The link this returns works without signing in, so access is decided before it is made.
    const post = postResult.value;
    const readable = await this.access.ensure(post.subject_id, caller);
    if (!readable.ok) return ErrCode(MessageCode.FILE_NOT_FOUND);
    if (caller.role === "student" && !(post.isPublished && isVisibleNow(post.publishAt, post.expiresAt))) return ErrCode(MessageCode.FILE_NOT_FOUND);
    const scope = await this.scopeResolver.resolveSubjectScope(post.subject_id);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId, scope);
      return Ok(url);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      // The record stays: a missing object may come back (restored bucket, new key), a row cannot.
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[PostAttachmentService.getDownloadUrl] storage error", { attachmentId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }
}
