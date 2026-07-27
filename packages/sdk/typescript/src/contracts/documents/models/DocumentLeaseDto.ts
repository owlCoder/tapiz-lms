export interface DocumentLeaseDto {
  sessionId: string;
  byAssistantId: number;
  expiresAt: string;
}

export interface SharedUnseenCountDto {
  count: number;
}

/**
 * Ably token request, forwarded to the Ably browser SDK unchanged.
 *
 * These are Ably's own signed fields; nothing in Tapiz reads them, so the shape mirrors Ably's
 * `TokenRequest` rather than being remodelled.
 */
export interface RealtimeTokenDto {
  keyName: string;
  timestamp: number;
  nonce: string;
  mac: string;
  clientId?: string;
  capability?: string;
  ttl?: number;
}
