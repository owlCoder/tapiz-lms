import type { TiptapDoc } from "./DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "./DocumentConfig";

/** Effective permission of the current user on a document. owner > edit > view. */
/**
 * `subject` is the implicit read-only grant every assistant teaching the document's subject gets
 * when no share row exists. Distinct from a `view` share (which is deliberate and counted as such)
 * and never a write permission.
 */
export type DocumentPermission = "owner" | "edit" | "view" | "subject";
export type SharePermission = "view" | "edit";

export interface DocumentDto {
  id: number;
  title: string;
  subjectId: number;
  folderId: number | null;
  ownerAssistantId: number;
  content: TiptapDoc;
  /** Increases with every body save; send it back as `baseContentVersion`. */
  contentVersion: number;
  headerConfig: HeaderConfig;
  footerConfig: FooterConfig;
  pageConfig: PageConfig;
  sortOrder: number;
  permission: DocumentPermission;
  editingByAssistantId: number | null;
  editingExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentNodeDto {
  id: number;
  title: string;
  folderId: number | null;
  ownerAssistantId: number;
  sortOrder: number;
  permission: DocumentPermission;
  sharedByAssistantId: number | null;
  /**
   * Assistant currently holding the edit lease, or `null` when nobody is. The server already
   * discards expired leases, so a non-null value always means "being edited right now" and the UI
   * never has to compare timestamps against the device clock.
   */
  editingByAssistantId: number | null;
  updatedAt: string;
}

export interface CreateDocumentDto {
  title: string;
  subjectId: number;
  folderId?: number | null;
  /**
   * Optional starter body (e.g. a template). Set at creation rather than by a follow-up update,
   * because content writes require a held edit lease and a brand-new document has none.
   */
  content?: TiptapDoc;
}

export interface UpdateDocumentDto {
  title?: string;
  content?: TiptapDoc;
  headerConfig?: HeaderConfig;
  footerConfig?: FooterConfig;
  pageConfig?: PageConfig;
  editingSessionId?: string;
  /** `contentVersion` this edit started from; a stale value is rejected as a conflict (409). */
  baseContentVersion?: number;
}

export interface MoveDocumentDto {
  subjectId: number;
  folderId?: number | null;
  sortOrder?: number;
}

export interface DuplicateDocumentDto {
  title?: string;
}

export interface DocumentShareListItem {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: SharePermission;
}
