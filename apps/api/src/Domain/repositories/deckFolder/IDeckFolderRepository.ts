import type { Result } from "../../../shared/result";
import type { DeckFolder } from "../../models/documents/DeckFolder";
import type { SharePermission } from "../../dto/decks/DeckPermission";

export interface IDeckFolderRepository {
  findById(id: number): Promise<Result<DeckFolder | null>>;
  create(params: {
    name: string;
    subjectId: number;
    parentId: number | null;
    assistantId: number;
    sortOrder: number;
  }): Promise<Result<DeckFolder>>;
  update(id: number, fields: Partial<{ name: string; sortOrder: number }>): Promise<Result<DeckFolder>>;
  move(id: number, params: { subjectId: number; parentId: number | null; sortOrder: number }): Promise<Result<DeckFolder>>;
  /** Delete a folder; contained decks are detached to the subject root (folder_id = null). */
  deleteAndDetachDecks(id: number): Promise<Result<void>>;
  maxSortOrder(subjectId: number, parentId: number | null): Promise<Result<number>>;

  upsertFolderShare(folderId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>>;
  removeFolderShare(folderId: number, assistantId: number): Promise<Result<void>>;
}
