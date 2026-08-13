import type { Deck } from "../../../Domain/models/documents/Deck";
import type { DeckDto } from "../../../Domain/dto/decks/DeckDto";
import type { DeckLeaseDto } from "../../../Domain/dto/decks/DeckLeaseDto";
import type { DeckPermission } from "../../../Domain/dto/decks/DeckPermission";
import type { DeckLeaseRow } from "../../../Domain/repositories/deck/IDeckRepository";

export function toDeckDto(deck: Deck, permission: DeckPermission): DeckDto {
  return {
    id: deck.id,
    title: deck.title,
    subjectId: deck.subject_id,
    folderId: deck.folder_id,
    ownerAssistantId: deck.owner_assistant_id,
    slides: deck.slides,
    deckConfig: deck.deck_config,
    sortOrder: deck.sort_order,
    permission,
    editingByAssistantId: deck.editing_by_assistant_id,
    editingExpiresAt: deck.editing_expires_at,
    locked: deck.locked_at !== null,
    lockedAt: deck.locked_at,
    lockedByAssistantId: deck.locked_by_assistant_id,
    createdAt: deck.createdAt,
    updatedAt: deck.updatedAt,
  };
}

export function toDeckLeaseDto(lease: DeckLeaseRow): DeckLeaseDto {
  return {
    sessionId: lease.editingSessionId,
    byAssistantId: lease.editingByAssistantId,
    expiresAt: lease.editingExpiresAt,
  };
}
