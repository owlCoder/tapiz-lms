import type { Result } from "../../../shared/result";
import type { DocumentFolder } from "../../models/documents/DocumentFolder";
import type { SharePermission } from "../../dto/documents/DocumentPermission";

export interface IDocumentFolderRepository {
  findById(id: number): Promise<Result<DocumentFolder | null>>;
  create(params: {
    name: string;
    subjectId: number;
    parentId: number | null;
    assistantId: number;
    sortOrder: number;
  }): Promise<Result<DocumentFolder>>;
  update(id: number, fields: Partial<{ name: string; sortOrder: number }>): Promise<Result<DocumentFolder>>;
  move(id: number, params: { subjectId: number; parentId: number | null; sortOrder: number }): Promise<Result<DocumentFolder>>;
  /** Delete a folder; contained documents are detached to the subject root (folder_id = null). */
  deleteAndDetachDocuments(id: number): Promise<Result<void>>;
  maxSortOrder(subjectId: number, parentId: number | null): Promise<Result<number>>;

  upsertFolderShare(folderId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>>;
  removeFolderShare(folderId: number, assistantId: number): Promise<Result<void>>;
}
