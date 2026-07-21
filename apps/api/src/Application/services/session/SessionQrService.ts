import QRCode from "qrcode";
import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import {
  deleteSessionScanCache,
  enrollmentSetKey,
  setSessionScanCache,
  warmEnrollmentCache,
} from "../../../Infrastructure/cache/scanCache";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { Session } from "../../../Domain/models/Session";
import { flushForSession } from "../../../Infrastructure/cache/attendanceBuffer";
import { qrImageKey } from "./sessionShared";

export class SessionQrService {
  constructor(
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
    private readonly logger: ILogger,
  ) {}

  async clearSessionArtifacts(sessionId: number, actionLabel: string): Promise<void> {
    await Promise.all([
      flushForSession(sessionId).catch((e) => this.logger.error(`[Buffer] flush before ${actionLabel}`, e)),
      deleteSessionScanCache(sessionId),
      getValkeyClient().del(qrImageKey(sessionId)).catch(() => {}),
    ]);
  }

  async buildAndCacheQR(
    session: Session,
    token: string,
    expiresAt: Date,
    subjectId: number,
  ): Promise<{ qrDataUrl: string; secondsLeft: number }> {
    const secondsLeft = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
    const payload = JSON.stringify({ sessionId: session.id, token, sessionNumber: session.sessionNumber });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });

    await Promise.all([
      setSessionScanCache(session.id, {
        token,
        expiresAt: expiresAt.toISOString(),
        subjectId,
        sessionNumber: session.sessionNumber,
        sessionType: session.sessionType,
        assistantId: session.assistant.id,
      }),
      getValkeyClient().setex(qrImageKey(session.id), secondsLeft, qrDataUrl).catch(() => {}),
    ]);

    return { qrDataUrl, secondsLeft };
  }

  async getQrDataUrl(session: Session, secondsLeft: number): Promise<string> {
    return cacheWithFallback<string>({
      key: qrImageKey(session.id),
      ttlSeconds: secondsLeft,
      serialize: (value) => value,
      deserialize: (raw) => raw,
      fetch: () => {
        const payload = JSON.stringify({
          sessionId: session.id,
          token: session.qrToken,
          sessionNumber: session.sessionNumber,
        });
        return QRCode.toDataURL(payload, { width: 300, margin: 2 });
      },
    });
  }

  async ensureEnrollmentWarm(subjectId: number): Promise<void> {
    try {
      const exists = await getValkeyClient().exists(enrollmentSetKey(subjectId));
      if (exists) return;

      const studentsResult = await this.subjectEnrollmentRepo.findSubjectStudents(subjectId);
      if (!studentsResult.ok) return;

      const studentIds = studentsResult.value.map((ss) => ss.student.id);
      await warmEnrollmentCache(subjectId, studentIds);
    } catch (e) {
      this.logger.error("[ScanCache] _ensureEnrollmentWarm error", e);
    }
  }
}
