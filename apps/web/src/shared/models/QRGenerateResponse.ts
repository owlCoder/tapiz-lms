export interface QRGenerateResponse {
  sessionId: number;
  sessionNumber: number;
  sessionType: string;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
  /**
   * Effective rotating-QR cadence in seconds, already resolved by the API as
   * (subject override ?? global default). Always concrete, never null.
   */
  rotateIntervalSeconds: number;
}
