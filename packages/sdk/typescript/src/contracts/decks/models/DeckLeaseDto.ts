export interface DeckLeaseDto {
  sessionId: string;
  byAssistantId: number;
  expiresAt: string;
}

export interface DeckSharedUnseenCountDto {
  count: number;
}
