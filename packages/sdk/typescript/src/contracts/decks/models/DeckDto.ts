import type { DeckContent, DeckConfig } from "./DeckContent";

/** Effective permission of the current user on a deck. owner > edit > view. */
export type DeckPermission = "owner" | "edit" | "view";
export type DeckSharePermission = "view" | "edit";

export interface DeckDto {
  id: number;
  title: string;
  subjectId: number;
  folderId: number | null;
  ownerAssistantId: number;
  slides: DeckContent;
  deckConfig: DeckConfig;
  sortOrder: number;
  permission: DeckPermission;
  editingByAssistantId: number | null;
  editingExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Lightweight tree node — carries `slideCount` instead of the slide bodies. */
export interface DeckNodeDto {
  id: number;
  title: string;
  folderId: number | null;
  ownerAssistantId: number;
  sortOrder: number;
  permission: DeckPermission;
  sharedByAssistantId: number | null;
  slideCount: number;
  themeId: string | null;
  updatedAt: string;
}

export interface CreateDeckDto {
  title: string;
  subjectId: number;
  folderId?: number | null;
}

export interface UpdateDeckDto {
  title?: string;
  slides?: DeckContent;
  deckConfig?: DeckConfig;
  editingSessionId?: string;
}

export interface MoveDeckDto {
  subjectId: number;
  folderId?: number | null;
  sortOrder?: number;
}

export interface DuplicateDeckDto {
  title?: string;
  folderId?: number | null;
}

export interface DeckShareListItem {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: DeckSharePermission;
}
