import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { MAX_INLINE_IMAGE_SIZE, ALLOWED_INLINE_IMAGE_MIME_TYPES } from "../../../shared/fileUpload";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError } from "../../../Infrastructure/storage/HttpFileStorageService";
import { sniffImageMime } from "./imageSniff";

/** What the client needs to place the image into content and render it immediately. */
export interface InlineImageUploadResult {
  fileId: string;
  url: string;
  width: number | null;
  height: number | null;
}

/**
 * Upload + URL resolution for images embedded inline in Tapiz Docs and Tapiz Decks.
 *
 * Deliberately knows nothing about decks or documents: the CALLER proves the user may write to the
 * container and passes the resolved `subjectId`. That keeps one copy of the size/MIME/storage rules
 * for both domains while leaving each one's own permission model where it belongs.
 *
 * Images live in the storage service (R2) and content stores only the returned `fileId`. Nothing
 * here ever puts bytes or a `data:` URL into Postgres — that is what keeps `decks.slides` and
 * `documents.content` small (see the storage projection in deck.schema.ts).
 */
export class InlineImageService {
  constructor(
    private readonly storage: IFileStorageProvider,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly logger: ILogger,
  ) {}

  /**
   * `folderPath` segregates media per container (`decks/12`, `documents/7`) so an orphaned file is
   * identifiable later. `isPublic` is false: these are course materials behind a signed URL.
   */
  async upload(params: {
    subjectId: number;
    actorId: number;
    folderPath: string;
    fileName: string;
    mimeType: string;
    buffer: Buffer;
  }): Promise<Result<InlineImageUploadResult>> {
    if (params.buffer.byteLength > MAX_INLINE_IMAGE_SIZE) {
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: 5 });
    }

    /*
     * Trust the BYTES, not the declared type. `file.type` comes from the client and is trivially
     * spoofed, so a renamed .exe or an SVG (script vector) would otherwise pass the MIME gate and
     * later be served back under an image content type. The magic-number check is what actually
     * constrains this to real JPEG/PNG/WebP.
     */
    const sniffed = sniffImageMime(params.buffer);
    if (!sniffed || !ALLOWED_INLINE_IMAGE_MIME_TYPES.has(sniffed.mimeType)) {
      return ErrCode(MessageCode.INVALID_FILE_TYPE);
    }

    const scope = await this.scopeResolver.resolveSubjectScope(params.subjectId);

    let uploaded;
    try {
      uploaded = await this.storage.upload(
        params.fileName,
        // The sniffed type wins, so what storage records matches the actual bytes.
        sniffed.mimeType,
        params.buffer,
        scope,
        `assistant:${params.actorId}`,
        params.folderPath,
        false,
      );
    } catch (e) {
      this.logger.error("[InlineImageService.upload] storage error", {
        subjectId: params.subjectId, fileName: params.fileName, error: e,
      });
      return Err("Greška pri upload-u slike", StatusByCode[ErrorCode.INTERNAL]);
    }

    // Resolve immediately so the editor can render without a second round-trip.
    let url: string;
    try {
      url = await this.storage.getDownloadUrl(uploaded.fileId, scope);
    } catch (e) {
      this.logger.error("[InlineImageService.upload] download-url error", {
        fileId: uploaded.fileId, error: e,
      });
      return Err("Greška pri upload-u slike", StatusByCode[ErrorCode.INTERNAL]);
    }

    return Ok({
      fileId: uploaded.fileId,
      url,
      width: sniffed.width,
      height: sniffed.height,
    });
  }

  /**
   * Raw bytes of a stored image, for bundling into a `.tapizdoc`/`.tapizdeck` archive.
   *
   * Returns null instead of failing when the file is gone: an export of a document whose image was
   * deleted from storage should still produce a usable archive minus that one picture, rather than
   * failing outright and leaving the user with no way to get their content out.
   */
  async fetchBytes(
    subjectId: number,
    fileId: string,
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);
    try {
      const result = await this.storage.download(fileId, scope);
      // `notModified` is only reachable with an `If-None-Match`, which is never sent here; the guard
      // is what narrows the union to the branch that actually carries bytes.
      if (result.notModified) return null;
      return {
        buffer: Buffer.from(result.body),
        mimeType: result.contentType ?? "application/octet-stream",
      };
    } catch (e) {
      if (e instanceof StorageFileNotFoundError) return null;
      this.logger.error("[InlineImageService.fetchBytes] storage error", { fileId, subjectId, error: e });
      return null;
    }
  }

  /**
   * Signed URL for an already-stored image. Signed URLs expire, so the client re-resolves on open
   * rather than persisting a URL alongside the `fileId`.
   */
  async resolveUrl(subjectId: number, fileId: string): Promise<Result<{ url: string }>> {
    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);
    try {
      return Ok({ url: await this.storage.getDownloadUrl(fileId, scope) });
    } catch (e) {
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[InlineImageService.resolveUrl] storage error", { fileId, subjectId, error: e });
      return Err("Greška pri učitavanju slike", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
