import type { Result } from "../../../shared/result";
import type { Document } from "../../models/documents/Document";
import type { DocumentTreeDto } from "../../dto/documents/DocumentTreeDto";
import type { SharePermission } from "../../dto/documents/DocumentPermission";
import type { DocumentShareListItem } from "../../dto/documents/DocumentShareDto";
import type { TiptapDoc } from "../../dto/documents/TiptapContent";
import type { StoredDocumentContent } from "../../ports/IDocumentContentStore";

/** Result of a lease mutation: row when the caller owns the lease, null when contended. */
export interface LeaseRow {
  editingSessionId: string;
  editingByAssistantId: number;
  editingExpiresAt: Date;
}

export interface IDocumentRepository {
  findTreeBySubject(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>>;
  findById(id: number): Promise<Result<Document | null>>;

  create(params: {
    title: string;
    subjectId: number;
    folderId: number | null;
    ownerAssistantId: number;
    sortOrder: number;
    /** Sanitized starter body (template). Omitted falls back to the column's empty-document default. */
    content?: unknown;
  }): Promise<Result<Document>>;

  /** Partial content/metadata update; persistence-only, no lease check. */
  updateFields(id: number, fields: Partial<{
    title: string;
    content: unknown;
    headerConfig: unknown;
    footerConfig: unknown;
    pageConfig: unknown;
  }>): Promise<Result<Document>>;

  /**
   * Content write and pointer swap in one conditional UPDATE: succeeds only while the row is still
   * at `expectedVersion` and, when `sessionId` is set, that session holds a live edit lease. Bumps
   * `content_version`. Null when either guard fails.
   */
  updateContent(id: number, params: {
    expectedVersion: number;
    sessionId: string | null;
    /** Inline column value: the body itself, or the empty document when `pointer` is set. */
    content: TiptapDoc;
    pointer: StoredDocumentContent | null;
    fields?: Partial<{ title: string; headerConfig: unknown; footerConfig: unknown; pageConfig: unknown }>;
  }): Promise<Result<Document | null>>;

  delete(id: number): Promise<Result<void>>;
  /** Copies metadata from `source`; the body is passed resolved (inline) and externalized afterwards. */
  duplicate(source: Document, params: { title: string; ownerAssistantId: number; folderId: number | null; sortOrder: number; content: TiptapDoc }): Promise<Result<Document>>;
  /** The subset of `fileIds` some document still points at. */
  findReferencedContentFileIds(fileIds: string[]): Promise<Result<string[]>>;

  move(id: number, params: { subjectId: number; folderId: number | null; sortOrder: number }): Promise<Result<Document>>;
  maxSortOrder(subjectId: number, folderId: number | null): Promise<Result<number>>;

  acquireLease(id: number, assistantId: number, sessionId: string, ttlSeconds: number): Promise<Result<LeaseRow | null>>;
  refreshLease(id: number, sessionId: string, ttlSeconds: number): Promise<Result<LeaseRow | null>>;
  releaseLeaseBestEffort(id: number, sessionId: string): Promise<Result<void>>;

  /** Effective share permission granted to an assistant via a direct document share. */
  findDocumentShare(documentId: number, assistantId: number): Promise<Result<SharePermission | null>>;
  /** Effective share permission granted to an assistant via the document's folder share. */
  findFolderShareForDocument(folderId: number, assistantId: number): Promise<Result<SharePermission | null>>;

  listDocumentShares(documentId: number): Promise<Result<DocumentShareListItem[]>>;
  upsertDocumentShare(documentId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>>;
  removeDocumentShare(documentId: number, assistantId: number): Promise<Result<void>>;
}
