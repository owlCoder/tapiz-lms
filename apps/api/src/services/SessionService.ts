import QRCode from "qrcode";
import type { ISessionService } from "../Domain/services/ISessionService";
import type { QRGenerateResult } from "../Domain/dto/QRGenerateResult";
import type { ISessionRepository } from "../Domain/repositories/ISessionRepository";
import type { ISubjectRepository } from "../Domain/repositories/ISubjectRepository";
import type { Session } from "../entities/Session";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { v4 as uuidv4 } from "uuid";
import { Result, Err, Ok } from "../core/Result";
import { SubjectAssistantRepository } from "../Database/repositories/SubjectAssistantRepository";

const QR_EXPIRY_SECONDS = parseInt(process.env.QR_EXPIRY_SECONDS ?? "300");

export class SessionService implements ISessionService {
  private readonly subjectAssistantRepo = new SubjectAssistantRepository();

  constructor(
    private readonly sessionRepo: ISessionRepository,
    private readonly subjectRepo: ISubjectRepository,
  ) {}

  async generateQR(assistantId: number, subjectId: number, sessionNumber: number): Promise<Result<QRGenerateResult>> {
    if (isNaN(sessionNumber) || sessionNumber < 1) {
      return Err("Unesite validan broj termina", StatusByCode[ErrorCode.VALIDATION]);
    }

    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    // Allow owner OR co-assistant
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const deactivateResult = await this.sessionRepo.deactivateByNumberAndSubject(sessionNumber, subjectId);
    if (!deactivateResult.ok) return deactivateResult;

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + QR_EXPIRY_SECONDS * 1000);

    const existingResult = await this.sessionRepo.findByNumberAndSubject(sessionNumber, subjectId);
    if (!existingResult.ok) return existingResult;

    let session: Session;
    const existing = existingResult.value;
    if (existing) {
      existing.qrToken = token;
      existing.qrExpiresAt = expiresAt;
      existing.isActive = true;
      const updateResult = await this.sessionRepo.update(existing);
      if (!updateResult.ok) return updateResult;
      session = updateResult.value;
    } else {
      const saveResult = await this.sessionRepo.save({
        sessionNumber, qrToken: token, qrExpiresAt: expiresAt, isActive: true, subject,
      });
      if (!saveResult.ok) return saveResult;
      session = saveResult.value;
    }

    const payload = JSON.stringify({ sessionId: session.id, token, sessionNumber });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });

    return Ok({
      sessionId: session.id, sessionNumber,
      qrDataUrl, expiresAt: expiresAt.toISOString(), expiresInSeconds: QR_EXPIRY_SECONDS,
    });
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    // Allow owner OR co-assistant
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const sessionsResult = await this.sessionRepo.findActiveBySubject(subjectId);
    if (!sessionsResult.ok) return sessionsResult;

    const results: QRGenerateResult[] = [];
    for (const session of sessionsResult.value) {
      const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
      if (secondsLeft <= 0) continue;
      const payload = JSON.stringify({ sessionId: session.id, token: session.qrToken, sessionNumber: session.sessionNumber });
      const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });
      results.push({
        sessionId: session.id,
        sessionNumber: session.sessionNumber,
        qrDataUrl,
        expiresAt: session.qrExpiresAt.toISOString(),
        expiresInSeconds: secondsLeft,
      });
    }

    return Ok(results);
  }

  async getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    const subject = subjectResult.value;
    if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    // Allow owner OR co-assistant
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) {
      return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    return this.sessionRepo.findAllBySubject(subjectId);
  }
}
