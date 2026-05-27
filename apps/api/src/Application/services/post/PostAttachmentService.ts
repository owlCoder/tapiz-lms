import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { MAX_ATTACHMENT_SIZE, ALLOWED_ATTACHMENT_MIME_TYPES } from "../../../shared/fileUpload";
import { PostAttachment } from "../../../Domain/models/PostAttachment";
import type { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import type { IPostAttachmentRepository } from "../../../Domain/repositories/post/IPostAttachmentRepository";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IPostAttachmentService } from "../../../Domain/services/post/IPostAttachmentService";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class PostAttachmentService implements IPostAttachmentService {
  constructor(
    private readonly postRepo: IPostRepository,
    private readonly attachmentRepo: IPostAttachmentRepository,
    private readonly storage: IFileStorageProvider,
    private readonly logger: ILogger,
  ) {}

  async upload(
    assistantId: number,
    postId: number,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<Result<PostAttachment>> {
    if (buffer.byteLength > MAX_ATTACHMENT_SIZE) {
      return Err("Fajl ne sme biti veći od 10 MB", StatusByCode[ErrorCode.VALIDATION]);
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
      return Err("Dozvoljeni formati: PDF, DOC/DOCX, PPT/PPTX, ZIP, TXT", StatusByCode[ErrorCode.VALIDATION]);
    }

    const ownerResult = await this.postRepo.isOwner(postId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `posts/${postId}`);
    } catch (e) {
      this.logger.error("[PostAttachmentService.upload] storage error", { postId, fileName, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri upload-u fajla: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }

    return this.attachmentRepo.create(postId, uploaded.fileId, uploaded.fileName, uploaded.mimeType, uploaded.size);
  }

  async deleteAllForPost(postId: number): Promise<void> {
    const result = await this.attachmentRepo.findByPost(postId);
    if (!result.ok) return;
    await Promise.allSettled(result.value.map((a) => this.storage.delete(a.fileId)));
  }

  async delete(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>> {
    const ownerResult = await this.postRepo.isOwner(postId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const attachResult = await this.attachmentRepo.findById(attachmentId);
    if (!attachResult.ok) return attachResult;
    if (!attachResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attachResult.value.post_id !== postId) return Err("Fajl ne pripada ovoj objavi", StatusByCode[ErrorCode.FORBIDDEN]);

    try {
      await this.storage.delete(attachResult.value.fileId);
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
    if (!attachResult.value) return Err("Fajl nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    try {
      const url = await this.storage.getDownloadUrl(attachResult.value.fileId);
      return Ok(url);
    } catch (e) {
      this.logger.error("[PostAttachmentService.getDownloadUrl] storage error", { attachmentId, error: e });
      const msg = e instanceof Error ? e.message : String(e);
      return Err(`Greška pri dobijanju download linka: ${msg}`, StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
