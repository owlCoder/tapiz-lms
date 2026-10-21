import type { Document } from "../../../Domain/models/documents/Document";
import type { DocumentDto } from "../../../Domain/dto/documents/DocumentDto";
import type { DocumentLeaseDto } from "../../../Domain/dto/documents/DocumentLeaseDto";
import type { DocumentPermission } from "../../../Domain/dto/documents/DocumentPermission";
import type { LeaseRow } from "../../../Domain/repositories/document/IDocumentRepository";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";

/** `content` is the resolved body: the row's inline column is empty while the body is in storage. */
export function toDocumentDto(doc: Document, permission: DocumentPermission, content: TiptapDoc): DocumentDto {
  return {
    id: doc.id,
    title: doc.title,
    subjectId: doc.subject_id,
    folderId: doc.folder_id,
    ownerAssistantId: doc.owner_assistant_id,
    content,
    contentVersion: doc.content_version,
    headerConfig: doc.header_config,
    footerConfig: doc.footer_config,
    pageConfig: doc.page_config,
    sortOrder: doc.sort_order,
    permission,
    editingByAssistantId: doc.editing_by_assistant_id,
    editingExpiresAt: doc.editing_expires_at,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toDocumentLeaseDto(lease: LeaseRow): DocumentLeaseDto {
  return {
    sessionId: lease.editingSessionId,
    byAssistantId: lease.editingByAssistantId,
    expiresAt: lease.editingExpiresAt,
  };
}
