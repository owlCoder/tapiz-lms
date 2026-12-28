import type { Document } from "../../../Domain/models/documents/Document";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";
import type { IDocumentContentStore, StoredDocumentContent } from "../../../Domain/ports/IDocumentContentStore";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { Ok, ErrCode, isErr, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { refusalCode } from "../storage/storageRefusal";

const EMPTY_DOCUMENT: TiptapDoc = { type: "doc", content: [] };

/** What a content write persists: the inline column value plus the object pointer, if any. */
export interface PreparedDocumentContent {
  inline: TiptapDoc;
  pointer: StoredDocumentContent | null;
}

/**
 * The one place that knows whether a document body is inline (`documents.content`) or an object in
 * file storage. Everything that reads a body (editor, export, templates, duplicate) goes through
 * `read`; everything that writes one goes through `prepare` and then commits the pointer swap.
 */
export class DocumentContentGateway {
  constructor(
    private readonly store: IDocumentContentStore,
    private readonly logger: ILogger,
  ) {}

  async read(doc: Document): Promise<Result<TiptapDoc>> {
    if (!doc.content_file_id || !doc.content_scope) return Ok(doc.content);
    if (!this.store.enabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);
    try {
      return Ok(await this.store.get(doc.content_scope, doc.content_file_id));
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[DocumentContentGateway.read] storage error", { documentId: doc.id, fileId: doc.content_file_id, error: e });
      return ErrCode(MessageCode.DOCUMENT_CONTENT_UNAVAILABLE);
    }
  }

  /**
   * Whether the row may be changed at all: body, title, place or deletion. A body kept in storage
   * has no other copy, so while it cannot be read the row stays exactly as it is.
   */
  async assertChangeable(doc: Document): Promise<Result<void>> {
    if (!currentPointer(doc)) return Ok(undefined);
    const body = await this.read(doc);
    return isErr(body) ? (body as Result<void>) : Ok(undefined);
  }

  /**
   * Uploads the body as a new object. A storage failure is not a failed save: the body is kept
   * inline instead, so autosave keeps working while storage is down and the next save moves it out.
   */
  async prepare(doc: Pick<Document, "id" | "subject_id">, version: number, content: TiptapDoc, actor: string): Promise<PreparedDocumentContent> {
    if (!this.store.enabled) return { inline: content, pointer: null };
    try {
      const pointer = await this.store.put({ subjectId: doc.subject_id, documentId: doc.id, version, content, actor });
      return { inline: EMPTY_DOCUMENT, pointer };
    } catch (e) {
      this.logger.warn("[DocumentContentGateway.prepare] storage write failed, keeping body inline", { documentId: doc.id, error: e });
      return { inline: content, pointer: null };
    }
  }

  /**
   * Best-effort delete of an object no row points at any more. Awaited by callers (a frozen
   * serverless instance would drop a floating promise); a failure only leaves an orphan for the
   * weekly content GC to remove.
   */
  async discard(pointer: Pick<StoredDocumentContent, "fileId" | "scope"> | null): Promise<void> {
    if (!pointer) return;
    try {
      await this.store.delete(pointer.scope, pointer.fileId);
    } catch (e) {
      this.logger.warn("[DocumentContentGateway.discard] storage delete failed, left for GC", { fileId: pointer.fileId, error: e });
    }
  }
}

/** The pointer a document row currently holds, or null for an inline body. */
export function currentPointer(doc: Pick<Document, "content_file_id" | "content_scope">): Pick<StoredDocumentContent, "fileId" | "scope"> | null {
  return doc.content_file_id && doc.content_scope ? { fileId: doc.content_file_id, scope: doc.content_scope } : null;
}
