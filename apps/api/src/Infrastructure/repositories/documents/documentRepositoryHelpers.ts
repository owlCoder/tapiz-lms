import type { Document } from "../../../Domain/models/Document";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../../../Domain/dto/documents/DocumentConfig";
import type { LeaseRow } from "../../../Domain/repositories/document/IDocumentRepository";
import { Document as DocumentModel } from "../../../Domain/models/Document";
import { documents } from "../../db/schema";

export type DocumentRow = typeof documents.$inferSelect;

export function mapDocumentRow(row: DocumentRow): Document {
  return Object.assign(new DocumentModel(), {
    id: row.id,
    title: row.title,
    subject_id: row.subject_id,
    folder_id: row.folder_id,
    owner_assistant_id: row.owner_assistant_id,
    content: row.content as TiptapDoc,
    header_config: row.header_config as HeaderConfig,
    footer_config: row.footer_config as FooterConfig,
    page_config: (row.page_config ?? {}) as PageConfig,
    sort_order: row.sort_order,
    editing_session_id: row.editing_session_id,
    editing_by_assistant_id: row.editing_by_assistant_id,
    editing_expires_at: row.editing_expires_at,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toLeaseRow(row: DocumentRow): LeaseRow {
  return {
    editingSessionId: row.editing_session_id!,
    editingByAssistantId: row.editing_by_assistant_id!,
    editingExpiresAt: row.editing_expires_at!,
  };
}

export function buildDocumentUpdates(fields: Partial<{
  title: string;
  content: unknown;
  headerConfig: unknown;
  footerConfig: unknown;
  pageConfig: unknown;
}>): Partial<typeof documents.$inferInsert> {
  const updates: Partial<typeof documents.$inferInsert> = { updatedAt: new Date() };
  if (fields.title !== undefined) updates.title = fields.title;
  if (fields.content !== undefined) updates.content = fields.content as TiptapDoc;
  if (fields.headerConfig !== undefined) updates.header_config = fields.headerConfig as HeaderConfig;
  if (fields.footerConfig !== undefined) updates.footer_config = fields.footerConfig as FooterConfig;
  if (fields.pageConfig !== undefined) updates.page_config = fields.pageConfig as PageConfig;
  return updates;
}

export function strongestSharedPermission(
  direct: SharePermission | undefined,
  viaFolder: SharePermission | undefined,
): SharePermission | undefined {
  if (direct === "edit" || viaFolder === "edit") return "edit";
  if (direct === "view" || viaFolder === "view") return "view";
  return undefined;
}

export function buildDocumentTree(
  subjectId: number,
  assistantId: number,
  folderRows: Array<{
    id: number;
    name: string;
    parent_id: number | null;
    assistant_id: number;
    sort_order: number;
  }>,
  docRows: Array<{
    id: number;
    title: string;
    folder_id: number | null;
    owner_assistant_id: number;
    sort_order: number;
    updatedAt: Date;
  }>,
  folderShareRows: Array<{
    folder_id: number | null;
    permission: string;
    shared_by: number;
  }>,
  docShareRows: Array<{
    document_id: number | null;
    permission: string;
    shared_by: number;
  }>,
): DocumentTreeDto {
  const sharedFolder = new Map<number, SharePermission>();
  const sharedDoc = new Map<number, SharePermission>();
  const sharedByFolder = new Map<number, number>();
  const sharedByDoc = new Map<number, number>();

  for (const share of folderShareRows) {
    if (share.folder_id !== null) {
      sharedFolder.set(share.folder_id, share.permission as SharePermission);
      sharedByFolder.set(share.folder_id, share.shared_by);
    }
  }
  for (const share of docShareRows) {
    if (share.document_id !== null) {
      sharedDoc.set(share.document_id, share.permission as SharePermission);
      sharedByDoc.set(share.document_id, share.shared_by);
    }
  }

  const tree: DocumentTreeDto = {
    subjectId,
    mine: { folders: [], documents: [] },
    shared: { folders: [], documents: [] },
  };

  for (const folder of folderRows) {
    if (folder.assistant_id === assistantId) {
      tree.mine.folders.push({
        id: folder.id,
        name: folder.name,
        parentId: folder.parent_id,
        assistantId: folder.assistant_id,
        sortOrder: folder.sort_order,
        permission: "owner",
        sharedByAssistantId: null,
      });
      continue;
    }
    if (sharedFolder.has(folder.id)) {
      tree.shared.folders.push({
        id: folder.id,
        name: folder.name,
        parentId: folder.parent_id,
        assistantId: folder.assistant_id,
        sortOrder: folder.sort_order,
        permission: sharedFolder.get(folder.id) === "edit" ? "edit" : "view",
        sharedByAssistantId: sharedByFolder.get(folder.id) ?? null,
      });
    }
  }

  for (const doc of docRows) {
    if (doc.owner_assistant_id === assistantId) {
      tree.mine.documents.push({
        id: doc.id,
        title: doc.title,
        folderId: doc.folder_id,
        ownerAssistantId: doc.owner_assistant_id,
        sortOrder: doc.sort_order,
        permission: "owner",
        sharedByAssistantId: null,
        updatedAt: doc.updatedAt,
      });
      continue;
    }

    const direct = sharedDoc.get(doc.id);
    const viaFolder = doc.folder_id !== null ? sharedFolder.get(doc.folder_id) : undefined;
    const permission = strongestSharedPermission(direct, viaFolder);
    if (!permission) continue;

    const fromDirect = direct === permission;
    tree.shared.documents.push({
      id: doc.id,
      title: doc.title,
      folderId: doc.folder_id,
      ownerAssistantId: doc.owner_assistant_id,
      sortOrder: doc.sort_order,
      permission,
      sharedByAssistantId: fromDirect
        ? (sharedByDoc.get(doc.id) ?? null)
        : (doc.folder_id !== null ? sharedByFolder.get(doc.folder_id) ?? null : null),
      updatedAt: doc.updatedAt,
    });
  }

  return tree;
}
