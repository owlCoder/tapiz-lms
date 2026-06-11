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
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";
import { SessionType } from "../../../Domain/types";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { QR_EXPIRY_SEC } from "../../../shared/config";
import { SessionAccessService } from "./SessionAccessService";
import { SessionQrService } from "./SessionQrService";
import { SessionSummaryEmailService } from "./SessionSummaryEmailService";
import { toSessionQrPayload } from "./sessionShared";

export class SessionBaseService implements ISessionBaseService {
  private readonly accessService: SessionAccessService;
  private readonly qrService: SessionQrService;
  private readonly summaryEmailService: SessionSummaryEmailService;

  constructor(
    private readonly sessionRepo: ISessionBaseRepository,
    subjectBaseRepo: ISubjectBaseRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
    subjectEnrollmentRepo: ISubjectEnrollmentRepository,
    private readonly logger: ILogger,
    assistantRepo?: IAssistantRepository,
    emailService?: IEmailService,
  ) {
    this.accessService = new SessionAccessService(
      this.sessionRepo,
      subjectBaseRepo,
      subjectAssistantRepo,
      subjectEnrollmentRepo,
    );
    this.qrService = new SessionQrService(subjectEnrollmentRepo, this.logger);
    this.summaryEmailService = new SessionSummaryEmailService(
      subjectEnrollmentRepo,
      this.logger,
      assistantRepo,
      emailService,
    );
  }

  async generateQR(assistantId: number, subjectId: number, sessionNumber: number, sessionType: SessionType = "Računarske vežbe"): Promise<Result<QRGenerateResult>> {
    const validInput = this.accessService.validateGenerateInput(sessionNumber, sessionType);
    if (!validInput.ok) return validInput;

    const subjectResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
    if (!subjectResult.ok) return subjectResult;

    const existingResult = await this.sessionRepo.findByNumberSubjectAndType(sessionNumber, subjectId, sessionType);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) {
      const oldId = existingResult.value.id;
      await this.qrService.clearSessionArtifacts(oldId, "generateQR");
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

    const { qrDataUrl, secondsLeft } = await this.qrService.buildAndCacheQR(session, token, expiresAt, subjectId);

    // Warm enrollment cache synchronously — must complete before QR is returned
    // so that all 200+ students hit Valkey instead of the DB on their first scan.
    await this.qrService.ensureEnrollmentWarm(subjectId).catch((e) => this.logger.error("[ScanCache] warm error", e));

    return Ok(toSessionQrPayload(session, qrDataUrl, expiresAt, secondsLeft));
  }

  async rotateQR(assistantId: number, sessionId: number): Promise<Result<QRGenerateResult>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!session.isActive) return Err("Termin nije aktivan", StatusByCode[ErrorCode.VALIDATION]);
    const accessResult = await this.accessService.ensureAssistantSessionAccess(assistantId, sessionId);
    if (!accessResult.ok) return accessResult;

    const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
    if (secondsLeft <= 0) return Err("Sesija je istekla", StatusByCode[ErrorCode.VALIDATION]);

    session.qrToken = crypto.randomUUID();
    const updateResult = await this.sessionRepo.update(session);
    if (!updateResult.ok) return updateResult;

    const { qrDataUrl } = await this.qrService.buildAndCacheQR(session, session.qrToken, new Date(session.qrExpiresAt), session.subject.id);

    return Ok(toSessionQrPayload(session, qrDataUrl, session.qrExpiresAt, secondsLeft));
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    const subjectResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
    if (!subjectResult.ok) return subjectResult;

    const sessionsResult = await this.sessionRepo.findActiveBySubject(subjectId);
    if (!sessionsResult.ok) return sessionsResult;

    const activeSessions = sessionsResult.value.filter(s =>
      Math.floor((new Date(s.qrExpiresAt).getTime() - Date.now()) / 1000) > 0,
    );
    const results = await Promise.all(activeSessions.map(async (session) => {
      const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
      const qrDataUrl = await this.qrService.getQrDataUrl(session, secondsLeft);
      return toSessionQrPayload(session, qrDataUrl, session.qrExpiresAt, secondsLeft);
    }));
    return Ok(results);
  }

  async getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>> {
    const subjectResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
    if (!subjectResult.ok) return subjectResult;
    return this.sessionRepo.findAllBySubject(subjectId);
  }

  async getSessionsForStudent(studentId: number, subjectId: number): Promise<Result<Session[]>> {
    const enrolledResult = await this.accessService.ensureStudentSubjectAccess(studentId, subjectId);
    if (!enrolledResult.ok) return enrolledResult;
    return this.sessionRepo.findAllBySubject(subjectId);
  }

  async deleteSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    if (!sessionResult.value) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.accessService.ensureAssistantSessionAccess(assistantId, sessionId);
    if (!accessResult.ok) return accessResult;
    await this.qrService.clearSessionArtifacts(sessionId, "delete");
    return this.sessionRepo.deleteById(sessionId);
  }

  async deactivateSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    const sessionResult = await this.accessService.ensureAssistantSessionAccess(assistantId, sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;

    await this.qrService.clearSessionArtifacts(sessionId, "deactivate");
    session.isActive = false;
    session.qrExpiresAt = new Date(0);
    const updateResult = await this.sessionRepo.update(session);
    if (!updateResult.ok) return updateResult;

    // waitUntil keeps the Vercel invocation alive so the summary email actually
    // sends after the response; _sendSummaryEmail handles its own errors.
    runInBackground("session-summary-email", this.summaryEmailService.sendSummaryEmail(assistantId, session));

    return Ok(undefined);
  }
}
