export interface QRGenerateResponse {
  sessionId: number;
  sessionNumber: number;
  sessionType: string;
  assistantId: number;
  assistantName: string;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
  /**
   * Effective rotating-QR cadence in seconds, already resolved server-side as
   * (subject override ?? global default). Always concrete, never null.
   */
  rotateIntervalSeconds: number;
}
