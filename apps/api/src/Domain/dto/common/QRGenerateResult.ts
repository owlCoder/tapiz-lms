import { SessionType } from "../../../Domain/types";

export interface QRGenerateResult {
  sessionId: number;
  sessionNumber: number;
  sessionType: SessionType;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
}