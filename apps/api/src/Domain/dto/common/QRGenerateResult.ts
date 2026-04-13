export interface QRGenerateResult {
  sessionId: number;
  sessionNumber: number;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
}
