import type { DocumentPermission } from "./DocumentDto";

export interface FolderNodeDto {
  id: number;
  name: string;
  parentId: number | null;
  assistantId: number;
  sortOrder: number;
  permission: DocumentPermission;
  sharedByAssistantId: number | null;
}

export interface CreateFolderDto {
  name: string;
  subjectId: number;
  parentId?: number | null;
}

export interface UpdateFolderDto {
  name?: string;
  sortOrder?: number;
}

export interface MoveFolderDto {
  subjectId: number;
  parentId?: number | null;
  sortOrder?: number;
}
