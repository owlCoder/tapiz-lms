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
}