import type { TiptapDoc } from "./DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "./DocumentConfig";

/** Effective permission of the current user on a document. owner > edit > view. */
export type DocumentPermission = "owner" | "edit" | "view";
export type SharePermission = "view" | "edit";

export interface DocumentDto {
  id: number;
  title: string;
  subjectId: number;
  folderId: number | null;
  ownerAssistantId: number;
  content: TiptapDoc;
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
  updatedAt: string;
}

export interface CreateDocumentDto {
  title: string;
  subjectId: number;
  folderId?: number | null;
}

export interface UpdateDocumentDto {
  title?: string;
  content?: TiptapDoc;
  headerConfig?: HeaderConfig;
  footerConfig?: FooterConfig;
  pageConfig?: PageConfig;
  editingSessionId?: string;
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
