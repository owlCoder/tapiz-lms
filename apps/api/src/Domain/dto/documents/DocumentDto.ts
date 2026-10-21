import type { TiptapDoc } from "./TiptapContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "./DocumentConfig";
import type { DocumentPermission } from "./DocumentPermission";

export interface CreateDocumentDto {
  title: string;
  subjectId: number;
  folderId?: number | null;
  /**
   * Optional starter body (template). Raw and unsafe like an update's content: the service runs it
   * through the same sanitizer before persisting. Needs no edit lease, since a document being
   * created cannot yet be held by anyone.
   */
  content?: unknown;
}

export interface UpdateDocumentDto {
  title?: string;
  /** Raw, unsafe Tiptap content; the service whitelists it via the sanitizer before persisting. */
  content?: unknown;
  headerConfig?: HeaderConfig;
  footerConfig?: FooterConfig;
  pageConfig?: PageConfig;
  /** Required to authorize a content/title write against the active edit lease. */
  editingSessionId?: string;
  /** `contentVersion` the editor loaded. Required with `content`; a mismatch (or absence) is a conflict. */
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

/** Document as exposed by the API, including the caller's effective permission. */
export interface DocumentDto {
  id: number;
  title: string;
  subjectId: number;
  folderId: number | null;
  ownerAssistantId: number;
  content: TiptapDoc;
  /** Increases with every body save; echoed back as `baseContentVersion`. */
  contentVersion: number;
  headerConfig: HeaderConfig;
  footerConfig: FooterConfig;
  pageConfig: PageConfig;
  sortOrder: number;
  permission: DocumentPermission;
  editingByAssistantId: number | null;
  editingExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Lightweight document node used inside the subject tree. */
export interface DocumentNodeDto {
  id: number;
  title: string;
  folderId: number | null;
  ownerAssistantId: number;
  sortOrder: number;
  permission: DocumentPermission;
  sharedByAssistantId: number | null;
  /**
   * Assistant currently holding the edit lease, or `null` when nobody is. Expiry is evaluated in
   * SQL against `now()`, so a stale lease never reaches the client as an active one and the UI does
   * not have to trust the device clock to decide.
   */
  editingByAssistantId: number | null;
  updatedAt: Date;
}
