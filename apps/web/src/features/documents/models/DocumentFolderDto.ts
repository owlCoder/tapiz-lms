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
