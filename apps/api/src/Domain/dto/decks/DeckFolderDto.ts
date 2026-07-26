import type { DeckPermission } from "./DeckPermission";

export interface CreateDeckFolderDto {
  name: string;
  subjectId: number;
  parentId?: number | null;
}

export interface UpdateDeckFolderDto {
  name?: string;
  sortOrder?: number;
}

export interface MoveDeckFolderDto {
  subjectId: number;
  parentId?: number | null;
  sortOrder?: number;
}

/** Folder node used inside the subject tree. */
export interface DeckFolderNodeDto {
  id: number;
  name: string;
  parentId: number | null;
  assistantId: number;
  sortOrder: number;
  permission: DeckPermission;
  sharedByAssistantId: number | null;
}
