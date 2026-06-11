import QRCode from "qrcode";
import type { ISessionBaseService } from "../../../Domain/services/session/ISessionBaseService";
import type { QRGenerateResult } from "../../../Domain/dto/common/QRGenerateResult";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Session } from "../../../Domain/models/Session";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { IEmailService } from "../../../Domain/ports/IEmailService";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";
import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { SessionType } from "../../../Domain/types";
import { flushForSession } from "../../../Infrastructure/cache/attendanceBuffer";
import {
  setSessionScanCache,
  deleteSessionScanCache,
  warmEnrollmentCache,
  enrollmentSetKey,
} from "../../../Infrastructure/cache/scanCache";
import { db } from "../../../Infrastructure/db/index";
import { attendances } from "../../../Infrastructure/db/schema";
import { eq, count } from "drizzle-orm";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { cacheKey } from "../../../shared/cacheKey";

import { QR_EXPIRY_SEC } from "../../../shared/config";
const VALID_SESSION_TYPES: SessionType[] = ["Predavanja", "Računarske vežbe", "Auditorne vežbe", "Laboratorijske vežbe", "Konsultacije"];
const qrImageKey = (sessionId: number) => cacheKey("session", "qr", sessionId);

export class SessionBaseService implements ISessionBaseService {
  constructor(
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly subjectBaseRepo: ISubjectBaseRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
    private readonly logger: ILogger,
    private readonly assistantRepo?: IAssistantRepository,
    private readonly emailService?: IEmailService,
  ) {}

  async generateQR(assistantId: number, subjectId: number, sessionNumber: number, sessionType: SessionType = "Računarske vežbe"): Promise<Result<QRGenerateResult>> {
    if (isNaN(sessionNumber) || sessionNumber < 1) return Err("Unesite validan broj termina", StatusByCode[ErrorCode.VALIDATION]);
    if (!VALID_SESSION_TYPES.includes(sessionType)) return Err("Neispravan tip termina", StatusByCode[ErrorCode.VALIDATION]);

    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const existingResult = await this.sessionRepo.findByNumberSubjectAndType(sessionNumber, subjectId, sessionType);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) {
      const oldId = existingResult.value.id;
      await Promise.all([
        flushForSession(oldId).catch((e) => this.logger.error("[Buffer] flush before generateQR", e)),
        deleteSessionScanCache(oldId),
        getValkeyClient().del(qrImageKey(oldId)).catch(() => {}),
      ]);
    }

    const deactivateResult = await this.sessionRepo.deactivateByNumberSubjectAndType(sessionNumber, subjectId, sessionType);
    if (!deactivateResult.ok) return deactivateResult;

    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + QR_EXPIRY_SEC * 1000);

    // Reuse the row fetched above — deactivate targets the same (number, subject, type)
    // predicate, and update() below overwrites every field deactivate touched.
    let session: Session;
    const existing = existingResult.value;
    if (existing) {
      existing.qrToken = token; existing.qrExpiresAt = expiresAt; existing.isActive = true; existing.sessionType = sessionType;
      const ur = await this.sessionRepo.update(existing);
      if (!ur.ok) return ur;
      session = ur.value;
    } else {
      const sr = await this.sessionRepo.save({ sessionNumber, qrToken: token, qrExpiresAt: expiresAt, isActive: true, sessionType, subject: subjectResult.value });
      if (!sr.ok) return sr;
      session = sr.value;
    }

    const { qrDataUrl, secondsLeft } = await this._buildAndCacheQR(session, token, expiresAt, subjectId);

    // Warm enrollment cache synchronously — must complete before QR is returned
    // so that all 200+ students hit Valkey instead of the DB on their first scan.
    await this._ensureEnrollmentWarm(subjectId).catch((e) => this.logger.error("[ScanCache] warm error", e));

    return Ok({ sessionId: session.id, sessionNumber: session.sessionNumber, sessionType: session.sessionType, qrDataUrl, expiresAt: expiresAt.toISOString(), expiresInSeconds: secondsLeft });
  }

  async rotateQR(assistantId: number, sessionId: number): Promise<Result<QRGenerateResult>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!session.isActive) return Err("Termin nije aktivan", StatusByCode[ErrorCode.VALIDATION]);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, session.subject.id);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
    if (secondsLeft <= 0) return Err("Sesija je istekla", StatusByCode[ErrorCode.VALIDATION]);

    session.qrToken = crypto.randomUUID();
    const updateResult = await this.sessionRepo.update(session);
    if (!updateResult.ok) return updateResult;

    const { qrDataUrl } = await this._buildAndCacheQR(session, session.qrToken, new Date(session.qrExpiresAt), session.subject.id);

    return Ok({ sessionId: session.id, sessionNumber: session.sessionNumber, sessionType: session.sessionType, qrDataUrl, expiresAt: session.qrExpiresAt.toISOString(), expiresInSeconds: secondsLeft });
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const sessionsResult = await this.sessionRepo.findActiveBySubject(subjectId);
    if (!sessionsResult.ok) return sessionsResult;

    const activeSessions = sessionsResult.value.filter(s =>
      Math.floor((new Date(s.qrExpiresAt).getTime() - Date.now()) / 1000) > 0,
    );
    const results = await Promise.all(activeSessions.map(async (session) => {
      const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
      // QR data URL is stored verbatim (not JSON) — identity (de)serializers preserve the exact format.
      const qrDataUrl = await cacheWithFallback<string>({
        key: qrImageKey(session.id),
        ttlSeconds: secondsLeft,
        serialize: (v) => v,
        deserialize: (raw) => raw,
        fetch: () => {
          const payload = JSON.stringify({ sessionId: session.id, token: session.qrToken, sessionNumber: session.sessionNumber });
          return QRCode.toDataURL(payload, { width: 300, margin: 2 });
        },
      });
      return { sessionId: session.id, sessionNumber: session.sessionNumber, sessionType: session.sessionType, qrDataUrl, expiresAt: session.qrExpiresAt.toISOString(), expiresInSeconds: secondsLeft };
    }));
    return Ok(results);
  }

  async getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sessionRepo.findAllBySubject(subjectId);
  }

  async getSessionsForStudent(studentId: number, subjectId: number): Promise<Result<Session[]>> {
    const enrolledResult = await this.subjectEnrollmentRepo.findEnrollment(studentId, subjectId);
    if (!enrolledResult.ok) return enrolledResult;
    if (!enrolledResult.value) return Err("Niste upisani na ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sessionRepo.findAllBySubject(subjectId);
  }

  async deleteSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    if (!sessionResult.value) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, sessionResult.value.subject.id);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    await Promise.all([
      flushForSession(sessionId).catch((e) => this.logger.error("[Buffer] flush before delete", e)),
      deleteSessionScanCache(sessionId),
      getValkeyClient().del(qrImageKey(sessionId)).catch(() => {}),
    ]);
    return this.sessionRepo.deleteById(sessionId);
  }

  async deactivateSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, session.subject.id);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    await Promise.all([
      flushForSession(sessionId).catch((e) => this.logger.error("[Buffer] flush before deactivate", e)),
      deleteSessionScanCache(sessionId),
      getValkeyClient().del(qrImageKey(sessionId)).catch(() => {}),
    ]);
    session.isActive = false;
    session.qrExpiresAt = new Date(0);
    const updateResult = await this.sessionRepo.update(session);
    if (!updateResult.ok) return updateResult;

    // waitUntil keeps the Vercel invocation alive so the summary email actually
    // sends after the response; _sendSummaryEmail handles its own errors.
    runInBackground("session-summary-email", this._sendSummaryEmail(assistantId, session));

    return Ok(undefined);
  }

  private async _buildAndCacheQR(
    session: Session, token: string, expiresAt: Date, subjectId: number,
  ): Promise<{ qrDataUrl: string; secondsLeft: number }> {
    const secondsLeft = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
    const payload = JSON.stringify({ sessionId: session.id, token, sessionNumber: session.sessionNumber });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });
    await Promise.all([
      setSessionScanCache(session.id, { token, expiresAt: expiresAt.toISOString(), subjectId, sessionNumber: session.sessionNumber }),
      getValkeyClient().setex(qrImageKey(session.id), secondsLeft, qrDataUrl).catch(() => {}),
    ]);
    return { qrDataUrl, secondsLeft };
  }

  private async _sendSummaryEmail(assistantId: number, session: Session): Promise<void> {
    if (!this.assistantRepo || !this.emailService) return;
    try {
      const subjectId = session.subject.id;
      const [assistantResult, enrolledResult, presentCount] = await Promise.all([
        this.assistantRepo.findById(assistantId),
        this.subjectEnrollmentRepo.findSubjectStudents(subjectId),
        db.select({ total: count() }).from(attendances).where(eq(attendances.session_id, session.id)).then(r => Number(r[0].total)),
      ]);
      if (!assistantResult.ok || !enrolledResult.ok) return;
      const totalEnrolled = enrolledResult.value.length;
      await this.emailService.sendSessionSummary(assistantResult.value.email, {
        subjectName: session.subject.name,
        sessionNumber: session.sessionNumber,
        sessionType: session.sessionType,
        presentCount,
        absentCount: Math.max(0, totalEnrolled - presentCount),
        totalEnrolled,
      });
    } catch (e) {
      this.logger.warn("[SessionBaseService._sendSummaryEmail] failed (fire-and-forget)", { assistantId, sessionId: session.id, error: e });
    }
  }

  private async _ensureEnrollmentWarm(subjectId: number): Promise<void> {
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
