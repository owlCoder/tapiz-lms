import type { ISessionBaseService } from "../../../Domain/services/session/ISessionBaseService";
import type { StudentSessionView } from "../../../Domain/dto/session/StudentSessionView";
import type { QRGenerateResult } from "../../../Domain/dto/common/QRGenerateResult";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Session } from "../../../Domain/models/Session";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { IEmailService } from "../../../Domain/ports/IEmailService";
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";
import { cacheAssistantAccess, isAssistantAccessCached } from "../../../Infrastructure/cache/scanCache";
import { SessionType } from "../../../Domain/types";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { QR_EXPIRY_SEC } from "../../../shared/config";
import { belgradeDate } from "../../../shared/localDate";
import { SessionAccessService } from "./SessionAccessService";
import { SessionQrService } from "./SessionQrService";
import { SessionSummaryEmailService } from "./SessionSummaryEmailService";
import { toSessionQrPayload } from "./sessionShared";
import type { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";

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
    private readonly assistantRepo?: IAssistantRepository,
    emailService?: IEmailService,
    notificationRepo?: INotificationBaseRepository,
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
      notificationRepo,
    );
  }

  async generateQR(assistantId: number, subjectId: number, sessionNumber: number, sessionType: SessionType = "Računarske vežbe"): Promise<Result<QRGenerateResult>> {
    const validInput = this.accessService.validateGenerateInput(sessionNumber, sessionType);
    if (!validInput.ok) return validInput;

    const subjectResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
    if (!subjectResult.ok) return subjectResult;

    // One session per held occurrence: re-opening today's class reuses its row (same id, same
    // roster for QR and manual entry); holding the same numbered class on another day is a new one.
    const heldOn = belgradeDate();
    const existingResult = await this.sessionRepo.findOccurrence(sessionNumber, subjectId, assistantId, sessionType, heldOn);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) {
      const oldId = existingResult.value.id;
      await this.qrService.clearSessionArtifacts(oldId, "generateQR");
    }

    const deactivateResult = await this.sessionRepo.deactivateByNumberSubjectAssistantAndType(sessionNumber, subjectId, assistantId, sessionType);
    if (!deactivateResult.ok) return deactivateResult;

    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + QR_EXPIRY_SEC * 1000);

    // Reuse the row fetched above — deactivate targets the same (number, subject, assistant, type)
    // predicate, and update() below overwrites every field deactivate touched.
    let session: Session;
    const existing = existingResult.value;
    if (existing) {
      existing.qrToken = token; existing.qrExpiresAt = expiresAt; existing.isActive = true; existing.sessionType = sessionType;
      // Re-opened on the same day: keep the occurrence, refresh when it was last opened.
      existing.lastOpenedAt = new Date();
      const ur = await this.sessionRepo.update(existing);
      if (!ur.ok) return ur;
      session = ur.value;
    } else {
      const sr = await this.sessionRepo.save({
        sessionNumber, qrToken: token, qrExpiresAt: expiresAt, isActive: true, sessionType, heldOn,
        subject: subjectResult.value,
        ...({ assistant_id: assistantId } as Partial<Session>),
      });
      if (!sr.ok) return sr;
      session = sr.value;
      if (!session.assistant && this.assistantRepo) {
        const assistantResult = await this.assistantRepo.findById(assistantId);
        if (assistantResult.ok && assistantResult.value) session.assistant = assistantResult.value;
      }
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
    if (!session) return ErrCode(MessageCode.SLOT_NOT_FOUND);
    if (!session.isActive) return ErrCode(MessageCode.SLOT_NOT_ACTIVE);
    const accessResult = await this.accessService.ensureAssistantSessionAccess(assistantId, sessionId);
    if (!accessResult.ok) return accessResult;

    const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
    if (secondsLeft <= 0) return ErrCode(MessageCode.SESSION_EXPIRED);

    const previousToken = session.qrToken;
    session.qrToken = crypto.randomUUID();
    // Token only: a full update() would invalidate every enrolled student's cached session list on
    // each rotation, re-loading it from the DB while the whole lecture hall is scanning.
    const updateResult = await this.sessionRepo.updateQrToken(session.id, session.qrToken);
    if (!updateResult.ok) return updateResult;

    const { qrDataUrl } = await this.qrService.buildAndCacheQR(session, session.qrToken, new Date(session.qrExpiresAt), session.subject.id, previousToken);

    return Ok(toSessionQrPayload(session, qrDataUrl, session.qrExpiresAt, secondsLeft));
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    // Polled every 5s by every open projector screen, so the access check goes through the same
    // Valkey grant the attendance scan path uses (revoked on unassign) instead of two DB reads.
    if (!(await isAssistantAccessCached(assistantId, subjectId))) {
      const subjectResult = await this.accessService.ensureAssistantSubjectAccess(assistantId, subjectId);
      if (!subjectResult.ok) return subjectResult;
      cacheAssistantAccess(assistantId, subjectId).catch(() => {});
    }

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

  async getSessionsForStudent(studentId: number, subjectId: number): Promise<Result<StudentSessionView[]>> {
    const enrolledResult = await this.accessService.ensureStudentSubjectAccess(studentId, subjectId);
    if (!enrolledResult.ok) return enrolledResult;
    return this.sessionRepo.findStudentViewBySubject(subjectId);
  }

  async deleteSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    if (!sessionResult.value) return ErrCode(MessageCode.SLOT_NOT_FOUND);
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
