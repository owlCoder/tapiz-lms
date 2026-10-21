import type { Document } from "../../../Domain/models/documents/Document";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../../../Domain/dto/documents/DocumentConfig";
import type { LeaseRow } from "../../../Domain/repositories/document/IDocumentRepository";
import { Document as DocumentModel } from "../../../Domain/models/documents/Document";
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
    content_file_id: row.content_file_id,
    content_scope: row.content_scope,
    content_version: row.content_version,
    content_bytes: row.content_bytes,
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
    /** Lease holder, already NULLed out by the query when the lease has expired. */
    editing_by_assistant_id: number | null;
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

  /*
   * Folder shares are inherited down the whole subtree — folders nest two levels, so a document in
   * a subfolder of a shared folder is covered too. All folder rows are already loaded here, so the
   * chain is walked in memory rather than with another query. Mirrors `deckRepositoryHelpers`.
   */
  const parentOf = new Map<number, number | null>(folderRows.map((f) => [f.id, f.parent_id]));

  /** Nearest ancestor (including `folderId` itself) carrying a share, with its grant. */
  function inheritedFolderShare(
    folderId: number,
  ): { permission: SharePermission; fromFolderId: number } | undefined {
    let current: number | null = folderId;
    const guard = new Set<number>();
    while (current !== null && !guard.has(current)) {
      guard.add(current);
      const permission = sharedFolder.get(current);
      if (permission) return { permission, fromFolderId: current };
      current = parentOf.get(current) ?? null;
    }
    return undefined;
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
    const inherited = inheritedFolderShare(folder.id);
    if (inherited) {
      tree.shared.folders.push({
        id: folder.id,
        name: folder.name,
        parentId: folder.parent_id,
        assistantId: folder.assistant_id,
        sortOrder: folder.sort_order,
        permission: inherited.permission === "edit" ? "edit" : "view",
        sharedByAssistantId: sharedByFolder.get(inherited.fromFolderId) ?? null,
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
        editingByAssistantId: doc.editing_by_assistant_id,
        updatedAt: doc.updatedAt,
      });
      continue;
    }

    const direct = sharedDoc.get(doc.id);
    const inheritedForDoc = doc.folder_id !== null ? inheritedFolderShare(doc.folder_id) : undefined;
    // No share at all still lists the document at the implicit `edit` level — the caller is an
    // assistant on this subject, so the access policy grants them edit access anyway.
    const permission = strongestSharedPermission(direct, inheritedForDoc?.permission) ?? "edit";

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
        : (inheritedForDoc ? sharedByFolder.get(inheritedForDoc.fromFolderId) ?? null : null),
      editingByAssistantId: doc.editing_by_assistant_id,
      updatedAt: doc.updatedAt,
    });
  }

  return tree;
}
