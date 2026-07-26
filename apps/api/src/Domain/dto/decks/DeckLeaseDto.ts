export interface AcquireDeckLeaseDto {
  sessionId: string;
}

export interface RefreshDeckLeaseDto {
  sessionId: string;
}

export interface ReleaseDeckLeaseDto {
  sessionId: string;
}

/** Active edit-lease state for a deck. */
export interface DeckLeaseDto {
  sessionId: string;
  byAssistantId: number;
  expiresAt: Date;
}
