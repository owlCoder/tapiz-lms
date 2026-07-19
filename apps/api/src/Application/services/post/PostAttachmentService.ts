import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { MAX_ATTACHMENT_SIZE, ALLOWED_ATTACHMENT_MIME_TYPES } from "../../../shared/fileUpload";
import { PostAttachment } from "../../../Domain/models/PostAttachment";
import type { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import type { IPostAttachmentRepository } from "../../../Domain/repositories/post/IPostAttachmentRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IPostAttachmentService } from "../../../Domain/services/post/IPostAttachmentService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Infrastructure/storage/HttpFileStorageService";

export class PostAttachmentService implements IPostAttachmentService {
  constructor(
    private readonly postRepo: IPostRepository,
    private readonly attachmentRepo: IPostAttachmentRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
    private readonly scopeResolver: SubjectScopeResolver,
  ) {}

  async upload(
    assistantId: number,
    postId: number,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<Result<PostAttachment>> {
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
      this.logger.error("[PostAttachmentService.upload] storage error", { postId, fileName, error: e });
      return Err("Greška pri upload-u fajla",  StatusByCode[ErrorCode.INTERNAL]);
    }

    return this.attachmentRepo.create(postId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteAllForPost(postId: number): Promise<void> {
    const result = await this.attachmentRepo.findByPost(postId);
    if (!result.ok) return;
    const postResult = await this.postRepo.findById(postId, null);
    if (!postResult.ok || !postResult.value) return;
    const scope = await this.scopeResolver.resolveSubjectScope(postResult.value.subject_id);
    await Promise.allSettled(result.value.map((a) => this.storage.delete(a.fileId, scope)));
  }

  async delete(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>> {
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

  async getDownloadUrl(attachmentId: number): Promise<Result<string>> {
    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const postResult = await this.postRepo.findById(attachResult.value.post_id, null);
    if (!postResult.ok) return postResult;
    if (!postResult.value) return ErrCode(MessageCode.FILE_NOT_FOUND);
    const scope = await this.scopeResolver.resolveSubjectScope(postResult.value.subject_id);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId, scope);
      return Ok(url);
    } catch (e) {
      if (e instanceof StorageFileNotFoundError) {
        await this.attachmentRepo.delete(attachmentId, attachResult.value.post_id);
        return ErrCode(MessageCode.FILE_NOT_FOUND);
      }
      this.logger.error("[PostAttachmentService.getDownloadUrl] storage error", { attachmentId, error: e });
      return Err("Greška pri dobijanju download linka",  StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
