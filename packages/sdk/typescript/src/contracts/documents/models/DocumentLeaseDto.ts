export interface DocumentLeaseDto {
  sessionId: string;
  byAssistantId: number;
  expiresAt: string;
}

export interface SharedUnseenCountDto {
  count: number;
}
