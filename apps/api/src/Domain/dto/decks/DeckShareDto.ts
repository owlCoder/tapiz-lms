import type { SharePermission } from "./DeckPermission";

export interface ShareDeckDto {
  assistantId: number;
  permission: SharePermission;
}

export interface ShareDeckFolderDto {
  assistantId: number;
  permission: SharePermission;
}

export interface DeckShareListItem {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: SharePermission;
}
