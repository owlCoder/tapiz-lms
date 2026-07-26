import type { Result } from "../../../shared/result";
import type { Deck } from "../../models/Deck";
import type { DeckTreeDto } from "../../dto/decks/DeckTreeDto";
import type { SharePermission } from "../../dto/decks/DeckPermission";
import type { DeckShareListItem } from "../../dto/decks/DeckShareDto";

/** Result of a lease mutation: row when the caller owns the lease, null when contended. */
export interface DeckLeaseRow {
  editingSessionId: string;
  editingByAssistantId: number;
  editingExpiresAt: Date;
}

export interface IDeckRepository {
  findTreeBySubject(subjectId: number, assistantId: number): Promise<Result<DeckTreeDto>>;
  findById(id: number): Promise<Result<Deck | null>>;

  create(params: {
    title: string;
    subjectId: number;
    folderId: number | null;
    ownerAssistantId: number;
    sortOrder: number;
  }): Promise<Result<Deck>>;

  /** Partial content/metadata update; persistence-only, no lease check. */
  updateFields(id: number, fields: Partial<{
    title: string;
    slides: unknown;
    deckConfig: unknown;
  }>): Promise<Result<Deck>>;

  /** Lease-guarded content update; succeeds only if the session still holds the lease. */
  updateWithLease(id: number, sessionId: string, fields: Partial<{
    title: string;
    slides: unknown;
    deckConfig: unknown;
  }>): Promise<Result<Deck | null>>;

  delete(id: number): Promise<Result<void>>;
  duplicate(source: Deck, params: { title: string; ownerAssistantId: number; folderId: number | null; sortOrder: number }): Promise<Result<Deck>>;
  move(id: number, params: { subjectId: number; folderId: number | null; sortOrder: number }): Promise<Result<Deck>>;
  maxSortOrder(subjectId: number, folderId: number | null): Promise<Result<number>>;

  /**
   * Sets or clears the owner's durable content lock. Locking also clears any live edit lease, so a
   * session that was mid-edit cannot keep saving through `updateWithLease`.
   */
  setLock(id: number, locked: boolean, byAssistantId: number): Promise<Result<Deck>>;

  acquireLease(id: number, assistantId: number, sessionId: string, ttlSeconds: number): Promise<Result<DeckLeaseRow | null>>;
  refreshLease(id: number, sessionId: string, ttlSeconds: number): Promise<Result<DeckLeaseRow | null>>;
  releaseLeaseBestEffort(id: number, sessionId: string): Promise<Result<void>>;

  /** Effective share permission granted to an assistant via a direct deck share. */
  findDeckShare(deckId: number, assistantId: number): Promise<Result<SharePermission | null>>;
  /** Effective share permission granted to an assistant via the deck's folder share. */
  findFolderShareForDeck(folderId: number, assistantId: number): Promise<Result<SharePermission | null>>;

  listDeckShares(deckId: number): Promise<Result<DeckShareListItem[]>>;
  upsertDeckShare(deckId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>>;
  removeDeckShare(deckId: number, assistantId: number): Promise<Result<void>>;

  countUnseenShares(assistantId: number): Promise<Result<number>>;
  markSharesSeen(assistantId: number): Promise<Result<void>>;
}
