import type { SharePermission } from "./DeckPermission";

export interface ShareDeckDto {
  assistantId: number;
  permission: SharePermission;
}

export interface ShareDeckFolderDto {
  assistantId: number;
  permission: SharePermission;
}

/** Count of shares newer than the assistant's last "seen" timestamp. */
export interface DeckSharedUnseenCountDto {
  count: number;
}

export interface DeckShareListItem {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: SharePermission;
}
