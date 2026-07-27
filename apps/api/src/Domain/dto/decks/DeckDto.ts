import type { DeckContent, DeckConfig } from "./DeckContent";
import type { DeckPermission } from "./DeckPermission";

export interface CreateDeckDto {
  title: string;
  subjectId: number;
  folderId?: number | null;
}

export interface UpdateDeckDto {
  title?: string;
  /** Raw, unsafe deck content; the service whitelists text nodes via the sanitizer before persisting. */
  slides?: unknown;
  deckConfig?: DeckConfig;
  /** Required to authorize a content/title write against the active edit lease. */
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

/** Deck as exposed by the API, including the caller's effective permission. */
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
  editingExpiresAt: Date | null;
  /** True while the owner has locked the deck; no content may change until they unlock it. */
  locked: boolean;
  lockedAt: Date | null;
  lockedByAssistantId: number | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Lightweight deck node used inside the subject tree — never carries slide content. */
export interface DeckNodeDto {
  id: number;
  title: string;
  folderId: number | null;
  ownerAssistantId: number;
  sortOrder: number;
  permission: DeckPermission;
  sharedByAssistantId: number | null;
  /** Slide count, so the tree can show "12 slajdova" without loading the deck body. */
  slideCount: number;
  /** Active visual template, when the deck was created or restyled from the gallery. */
  themeId: string | null;
  /** True while the owner has locked the deck, so the list can mark it before it is opened. */
  locked: boolean;
  /**
   * Assistant currently holding the edit lease, or `null` when nobody is. Expiry is evaluated in
   * SQL against `now()`, so a stale lease never reaches the client as an active one and the UI
   * does not have to trust the device clock to decide.
   */
  editingByAssistantId: number | null;
  updatedAt: Date;
}
