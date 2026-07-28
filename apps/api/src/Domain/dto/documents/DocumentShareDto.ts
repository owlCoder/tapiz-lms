import type { SharePermission } from "./DocumentPermission";

export interface ShareDocumentDto {
  assistantId: number;
  permission: SharePermission;
}

export interface ShareFolderDto {
  assistantId: number;
  permission: SharePermission;
}

export interface DocumentShareListItem {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: SharePermission;
}
