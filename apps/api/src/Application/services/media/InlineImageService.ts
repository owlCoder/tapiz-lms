import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { MAX_INLINE_IMAGE_SIZE, ALLOWED_INLINE_IMAGE_MIME_TYPES } from "../../../shared/fileUpload";
import type { IFileStorageProvider, StoredFileListItem } from "../../../Domain/ports/IFileStorageProvider";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { StorageFileNotFoundError, StorageRefusedError } from "../../../Domain/ports/fileStorageErrors";
import { sniffImageMime } from "./imageSniff";
import { refusalCode } from "../storage/storageRefusal";

/** What the client needs to place the image into content and render it immediately. */
export interface InlineImageUploadResult {
  fileId: string;
  url: string;
  width: number | null;
  height: number | null;
}

/** Metadata shown in the reusable, subject-scoped editor media library. */
export interface InlineImageLibraryItem {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

const LIBRARY_FOLDERS = ["documents/", "decks/"] as const;
const LIBRARY_PAGE_SIZE = 200;
/**
 * Storage's DELETE is a hard delete, but document/deck bodies intentionally keep only `fileId` and
 * there is no reference-count table yet. Moving a removed library item outside these two prefixes
 * makes it disappear from the picker without breaking an older document, deck, PDF or archive that
 * still references the same bytes. A future reference-aware GC may hard-delete hidden files safely.
 */
const HIDDEN_LIBRARY_FOLDER = "editor-library-hidden";

/**
 * Upload + URL resolution for images embedded inline in Tapiz Docs and Tapiz Decks.
 *
 * Deliberately knows nothing about decks or documents: the CALLER proves the user may write to the
 * container and passes the resolved `subjectId`. That keeps one copy of the size/MIME/storage rules
 * for both domains while leaving each one's own permission model where it belongs.
 *
 * Images live in file storage (R2) and content stores only the returned `fileId`. Nothing
 * here ever puts bytes or a `data:` URL into Postgres — that is what keeps `decks.slides` and
 * `documents.content` small (see the storage projection in deck.schema.ts).
 */
export class InlineImageService {
  constructor(
    private readonly storage: IFileStorageProvider,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly logger: ILogger,
  ) {}

  get disabled(): boolean {
    return this.storage.disabled === true;
  }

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
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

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
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[InlineImageService.upload] storage error", {
        subjectId: params.subjectId, fileName: params.fileName, error: e,
      });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    // Resolve immediately so the editor can render without a second round-trip.
    let url: string;
    try {
      url = await this.storage.getDownloadUrl(uploaded.fileId, scope);
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[InlineImageService.upload] download-url error", {
        fileId: uploaded.fileId, error: e,
      });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    return Ok({
      fileId: uploaded.fileId,
      url,
      width: sniffed.width,
      height: sniffed.height,
    });
  }

  /**
   * Returns the caller's newest editor-uploaded images in this subject, across both Docs and Decks.
   * Storage keeps one subject scope for both domains, while `createdBy` keeps one assistant from
   * removing another assistant's personal reusable assets in a shared course.
   */
  async listLibrary(subjectId: number, actorId?: number): Promise<Result<InlineImageLibraryItem[]>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);
    const found: StoredFileListItem[] = [];
    const expectedActor = actorId == null ? null : `assistant:${actorId}`;

    try {
      // Two bounded storage calls, one per editor folder root. Imported archive images live under
      // `documents/imported` / `decks/imported`, so the prefix listing includes them too.
      for (const folderPath of LIBRARY_FOLDERS) {
        const page = await this.storage.list(scope, { folderPath, limit: LIBRARY_PAGE_SIZE });
        found.push(...page.items);
      }
    } catch (e) {
      this.logger.error("[InlineImageService.listLibrary] storage error", { subjectId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    const unique = new Map<string, InlineImageLibraryItem>();
    for (const file of found) {
      if (expectedActor !== null && file.createdBy !== expectedActor) continue;
      if (!ALLOWED_INLINE_IMAGE_MIME_TYPES.has(file.mimeType)) continue;
      unique.set(file.fileId, {
        fileId: file.fileId,
        name: file.name,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        createdAt: file.createdAt,
      });
    }

    return Ok([...unique.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  /**
   * Removes one of the caller's editor assets from the reusable library without destroying its
   * bytes. The membership/owner check is essential: storage scope also contains materials and other
   * assistants' subject files, so a guessed UUID must never let this endpoint mutate those.
   */
  async deleteLibraryImage(subjectId: number, actorId: number, fileId: string): Promise<Result<void>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const library = await this.listLibrary(subjectId, actorId);
    if (!library.ok) return Err(library.error, library.statusCode);
    if (!library.value.some((item) => item.fileId === fileId)) return ErrCode(MessageCode.FILE_NOT_FOUND);

    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);
    try {
      await this.storage.updateFolderPath(fileId, scope, HIDDEN_LIBRARY_FOLDER, `assistant:${actorId}`);
      return Ok(undefined);
    } catch (e) {
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[InlineImageService.deleteLibraryImage] storage error", {
        subjectId, fileId, error: e,
      });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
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
    if (this.disabled) return null;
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
      // A refusal is about the whole bucket: an export that silently lost its pictures would look
      // complete, so it fails instead.
      if (e instanceof StorageRefusedError) throw e;
      this.logger.error("[InlineImageService.fetchBytes] storage error", { fileId, subjectId, error: e });
      return null;
    }
  }

  /**
   * Signed URL for an already-stored image. Signed URLs expire, so the client re-resolves on open
   * rather than persisting a URL alongside the `fileId`.
   */
  async resolveUrl(subjectId: number, fileId: string): Promise<Result<{ url: string }>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);
    try {
      return Ok({ url: await this.storage.getDownloadUrl(fileId, scope) });
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      if (e instanceof StorageFileNotFoundError) return ErrCode(MessageCode.FILE_NOT_FOUND);
      this.logger.error("[InlineImageService.resolveUrl] storage error", { fileId, subjectId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }
}
