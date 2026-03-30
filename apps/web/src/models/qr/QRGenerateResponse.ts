export interface QRGenerateResponse {
  sessionId: number;
  sessionNumber: number;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
}
