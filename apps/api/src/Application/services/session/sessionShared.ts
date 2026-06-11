import type { Session } from "../../../Domain/models/Session";
import { SessionType } from "../../../Domain/types";
import { cacheKey } from "../../../shared/cacheKey";

export const VALID_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Laboratorijske vežbe",
  "Konsultacije",
];

export const qrImageKey = (sessionId: number) => cacheKey("session", "qr", sessionId);

export type SessionQrPayload = {
  sessionId: number;
  sessionNumber: number;
  sessionType: SessionType;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
};

export function toSessionQrPayload(
  session: Session,
  qrDataUrl: string,
  expiresAt: Date,
  expiresInSeconds: number,
): SessionQrPayload {
  return {
    sessionId: session.id,
    sessionNumber: session.sessionNumber,
    sessionType: session.sessionType,
    qrDataUrl,
    expiresAt: expiresAt.toISOString(),
    expiresInSeconds,
  };
}
