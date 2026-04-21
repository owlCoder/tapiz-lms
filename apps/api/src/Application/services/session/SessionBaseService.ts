import QRCode from "qrcode";
import type { ISessionBaseService } from "../../../Domain/services/session/ISessionBaseService";
import type { QRGenerateResult } from "../../../Domain/dto/common/QRGenerateResult";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Session } from "../../../Domain/models/Session";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { v4 as uuidv4 } from "uuid";
import { Result, Err, Ok } from "../../../core/Result";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { SessionType } from "../../../types";

const QR_EXPIRY_SECONDS = parseInt(process.env.QR_EXPIRY_SECONDS ?? "300");

const VALID_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Labaratorijske vežbe",
];

/** Valkey key for a cached QR data-URL. TTL matches the QR token expiry. */
const qrCacheKey = (sessionId: number) => `session:qr:${sessionId}`;

export class SessionBaseService implements ISessionBaseService {
  constructor(
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly subjectBaseRepo: ISubjectBaseRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async rotateQR(
    assistantId: number,
    sessionId: number,
  ): Promise<Result<QRGenerateResult>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!session.isActive) return Err("Termin nije aktivan", StatusByCode[ErrorCode.VALIDATION]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, session.subject.id);
    if (!accessResult.ok || !accessResult.value)
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    // Check session has not expired
    const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
    if (secondsLeft <= 0) return Err("Sesija je istekla", StatusByCode[ErrorCode.VALIDATION]);

    // Rotate only the token — expiresAt stays unchanged
    session.qrToken = uuidv4();
    const updateResult = await this.sessionRepo.update(session);
    if (!updateResult.ok) return updateResult;

    const payload = JSON.stringify({ sessionId: session.id, token: session.qrToken, sessionNumber: session.sessionNumber });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });

    try {
      await getValkeyClient().setex(qrCacheKey(session.id), secondsLeft, qrDataUrl);
    } catch { /* non-fatal */ }

    return Ok({
      sessionId: session.id,
      sessionNumber: session.sessionNumber,
      sessionType: session.sessionType,
      qrDataUrl,
      expiresAt: session.qrExpiresAt.toISOString(),
      expiresInSeconds: secondsLeft,
    });
  }

  async generateQR(
    assistantId: number,
    subjectId: number,
    sessionNumber: number,
    sessionType: SessionType = "Računarske vežbe",
  ): Promise<Result<QRGenerateResult>> {
    if (isNaN(sessionNumber) || sessionNumber < 1)
      return Err("Unesite validan broj termina", StatusByCode[ErrorCode.VALIDATION]);
    if (!VALID_SESSION_TYPES.includes(sessionType))
      return Err("Neispravan tip termina", StatusByCode[ErrorCode.VALIDATION]);

    const subjectResult = await this.subjectBaseRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    // Deactivate only the matching (number + type) combination — other types are untouched.
    const deactivateResult = await this.sessionRepo.deactivateByNumberSubjectAndType(sessionNumber, subjectId, sessionType);
    if (!deactivateResult.ok) return deactivateResult;

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + QR_EXPIRY_SECONDS * 1000);

    // Look up by all three parts of the natural key.
    const existingResult = await this.sessionRepo.findByNumberSubjectAndType(sessionNumber, subjectId, sessionType);
    if (!existingResult.ok) return existingResult;

    let session: Session;
    const existing = existingResult.value;
    if (existing) {
      existing.qrToken = token;
      existing.qrExpiresAt = expiresAt;
      existing.isActive = true;
      existing.sessionType = sessionType;
      const updateResult = await this.sessionRepo.update(existing);
      if (!updateResult.ok) return updateResult;
      session = updateResult.value;
    } else {
      const saveResult = await this.sessionRepo.save({
        sessionNumber, qrToken: token, qrExpiresAt: expiresAt, isActive: true,
        sessionType, subject: subjectResult.value,
      });
      if (!saveResult.ok) return saveResult;
      session = saveResult.value;
    }

    const payload = JSON.stringify({ sessionId: session.id, token, sessionNumber });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });

    try {
      await getValkeyClient().setex(qrCacheKey(session.id), QR_EXPIRY_SECONDS, qrDataUrl);
    } catch { /* cache failure is non-fatal */ }

    return Ok({
      sessionId: session.id,
      sessionNumber,
      sessionType: session.sessionType,
      qrDataUrl,
      expiresAt: expiresAt.toISOString(),
      expiresInSeconds: QR_EXPIRY_SECONDS,
    });
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    const subjectResult = await this.subjectBaseRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const sessionsResult = await this.sessionRepo.findActiveBySubject(subjectId);
    if (!sessionsResult.ok) return sessionsResult;

    const redis = getValkeyClient();
    const results: QRGenerateResult[] = [];

    for (const session of sessionsResult.value) {
      const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
      if (secondsLeft <= 0) continue;

      let qrDataUrl: string | null = null;
      try {
        qrDataUrl = await redis.get(qrCacheKey(session.id));
      } catch { /* fall through to re-encode */ }

      if (!qrDataUrl) {
        const payload = JSON.stringify({ sessionId: session.id, token: session.qrToken, sessionNumber: session.sessionNumber });
        qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });
        try {
          await redis.setex(qrCacheKey(session.id), secondsLeft, qrDataUrl);
        } catch { /* non-fatal */ }
      }

      results.push({
        sessionId: session.id,
        sessionNumber: session.sessionNumber,
        sessionType: session.sessionType,
        qrDataUrl,
        expiresAt: session.qrExpiresAt.toISOString(),
        expiresInSeconds: secondsLeft,
      });
    }
    return Ok(results);
  }

  async getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>> {
    const subjectResult = await this.subjectBaseRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sessionRepo.findAllBySubject(subjectId);
  }

  async deleteSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    if (!sessionResult.value) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, sessionResult.value.subject.id);
    if (!accessResult.ok || !accessResult.value)
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    // Evict cached QR code
    try {
      await getValkeyClient().del(`session:qr:${sessionId}`);
    } catch { /* non-fatal */ }

    // Attendances are removed automatically via ON DELETE CASCADE on session_id FK
    return this.sessionRepo.deleteById(sessionId);
  }

  async deactivateSession(assistantId: number, sessionId: number, subjectId: number, sessionType: SessionType): Promise<Result<void>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, session.subject.id);
    if (!accessResult.ok || !accessResult.value)
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    // Evict cached QR code
    try {
      await getValkeyClient().del(`session:qr:${sessionId}`);
    } catch { /* non-fatal */ }

    // Mark session inactive and expire the QR — attendances and prisustva are preserved.
    session.isActive = false;
    session.qrExpiresAt = new Date(0); // force QR to appear expired immediately
    const updateResult = await this.sessionRepo.update(session);
    if (!updateResult.ok) return updateResult;

    return Ok(undefined);
  }
}