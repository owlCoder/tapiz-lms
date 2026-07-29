import { SessionType } from "../../types";

export interface QRGenerateResult {
  sessionId: number;
  sessionNumber: number;
  sessionType: SessionType;
  assistantId: number;
  assistantName: string;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
  /**
   * Effective rotating-QR cadence in seconds, already resolved server-side as
   * (subject override ?? global default). Always concrete, never null, so the client
   * simply uses it instead of carrying its own hardcoded interval.
   */
  rotateIntervalSeconds: number;
}