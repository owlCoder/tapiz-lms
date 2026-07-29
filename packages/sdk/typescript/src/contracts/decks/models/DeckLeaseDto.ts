export interface DeckLeaseDto {
  sessionId: string;
  byAssistantId: number;
  expiresAt: string;
}

/**
 * Presence token payload, identical for decks and documents because it is Ably's own shape rather
 * than ours. Re-exported here so deck consumers do not have to reach into the documents contracts.
 */
export type { RealtimeTokenDto } from "../../documents/models/DocumentLeaseDto";
