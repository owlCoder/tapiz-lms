import type { DeckContent, DeckConfig } from "./DeckContent";

/** Effective permission of the current user on a deck. owner > edit > view. */
/**
 * `subject` is the implicit read-only grant every assistant teaching the deck's subject gets when
 * no share row exists. It is deliberately distinct from a `view` share so "shared with me" counts
 * (which read `deck_shares`) are not inflated by it, and it is never a write permission.
 */
export type DeckPermission = "owner" | "edit" | "view" | "subject";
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
  /** True while the owner has locked the deck; no content may change until they unlock it. */
  locked: boolean;
  lockedAt: string | null;
  lockedByAssistantId: number | null;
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
  /** True while the owner has locked the deck, so the list can mark it before it is opened. */
  locked: boolean;
  /**
   * Assistant currently holding the edit lease, or `null` when nobody is. The server already
   * discards expired leases, so a non-null value always means "being edited right now" and the UI
   * never has to compare timestamps against the device clock.
   */
  editingByAssistantId: number | null;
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

/** Owner-only durable content freeze. `true` locks the deck, `false` releases it. */
export interface SetDeckLockDto {
  locked: boolean;
}

export interface DeckShareListItem {
  assistantId: number;
  firstName: string;
  lastName: string;
  email: string;
  permission: DeckSharePermission;
}
