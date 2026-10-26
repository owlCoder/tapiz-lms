import type { Session } from "../../../Domain/models/Session";
import { SessionType } from "../../../Domain/types";
import { cacheKey } from "../../../shared/cacheKey";
import {
  QR_ROTATE_INTERVAL_MAX_SEC,
  QR_ROTATE_INTERVAL_MIN_SEC,
  QR_ROTATE_INTERVAL_SEC,
} from "../../../shared/config";

export const VALID_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Laboratorijske vežbe",
  "Konsultacije",
];

export const qrImageKey = (sessionId: number, token: string) => cacheKey("session", "qr", sessionId, token);

export type SessionQrPayload = {
  sessionId: number;
  sessionNumber: number;
  sessionType: SessionType;
  assistantId: number;
  assistantName: string;
  qrDataUrl: string;
  expiresAt: string;
  expiresInSeconds: number;
  /**
   * Effective rotating-QR cadence for this session, in seconds — already resolved
   * (subject override ?? global default), so the client never has to know the default.
   * Always a concrete number, so a client that previously hardcoded 30s can switch to
   * this field without a null branch.
   */
  rotateIntervalSeconds: number;
};

/**
 * Resolve the cadence a session's QR should roll at.
 *
 * `session.subject` is already loaded on every QR path (generate/rotate/active all go through
 * a repository that joins it), so this is a plain field read — no extra query, which matters
 * because these are hot paths under the serverless connection budget.
 *
 * A subject with no override inherits QR_ROTATE_INTERVAL_SEC, whose default equals the value
 * the web client used to hardcode, so nothing changes for existing subjects.
 */
export function resolveRotateIntervalSeconds(session: Session): number {
  const override = session.subject?.qrRotateIntervalSec;
  if (override == null) return QR_ROTATE_INTERVAL_SEC;
  return Math.min(QR_ROTATE_INTERVAL_MAX_SEC, Math.max(QR_ROTATE_INTERVAL_MIN_SEC, override));
}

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
    assistantId: session.assistant.id,
    assistantName: `${session.assistant.firstName} ${session.assistant.lastName}`,
    qrDataUrl,
    expiresAt: expiresAt.toISOString(),
    expiresInSeconds,
    rotateIntervalSeconds: resolveRotateIntervalSeconds(session),
  };
}
