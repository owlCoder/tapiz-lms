export interface QRGenerateResponse {
  sessionId: number;
  sessionNumber: number;
  sessionType: string;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
}
