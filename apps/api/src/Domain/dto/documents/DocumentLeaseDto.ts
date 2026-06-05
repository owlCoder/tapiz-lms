export interface AcquireDocumentLeaseDto {
  sessionId: string;
}

export interface RefreshDocumentLeaseDto {
  sessionId: string;
}

export interface ReleaseDocumentLeaseDto {
  sessionId: string;
}

/** Active edit-lease state for a document. */
export interface DocumentLeaseDto {
  sessionId: string;
  byAssistantId: number;
  expiresAt: Date;
}
