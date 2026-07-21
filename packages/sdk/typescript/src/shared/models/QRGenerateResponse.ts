export interface QRGenerateResponse {
  sessionId: number;
  sessionNumber: number;
  sessionType: string;
  assistantId: number;
  assistantName: string;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
}
