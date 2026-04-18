import QRCode from "qrcode";
import type { ISessionBaseService } from "../../../Domain/services/session/ISessionBaseService";
import type { QRGenerateResult } from "../../../Domain/dto/common/QRGenerateResult";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Session } from "../../../Domain/models/Session";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../core/Result";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { UUIDHelper } from "../../../helpers/uuid/uuidImportert";

const QR_EXPIRY_SECONDS = parseInt(process.env.QR_EXPIRY_SECONDS ?? "300");

export class SessionBaseService implements ISessionBaseService {
  constructor(
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly subjectBaseRepo: ISubjectBaseRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async generateQR(assistantId: number, subjectId: number, sessionNumber: number): Promise<Result<QRGenerateResult>> {
    if (isNaN(sessionNumber) || sessionNumber < 1)
      return Err("Unesite validan broj termina", StatusByCode[ErrorCode.VALIDATION]);
    const subjectResult = await this.subjectBaseRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const deactivateResult = await this.sessionRepo.deactivateByNumberAndSubject(sessionNumber, subjectId);
    if (!deactivateResult.ok) return deactivateResult;

    const v7 = await UUIDHelper.getV7();
    const token = v7();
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
        sessionNumber, qrToken: token, qrExpiresAt: expiresAt, isActive: true, subject: subjectResult.value,
      });
      if (!saveResult.ok) return saveResult;
      session = saveResult.value;
    }

    const payload = JSON.stringify({ sessionId: session.id, token, sessionNumber });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });
    return Ok({ sessionId: session.id, sessionNumber, qrDataUrl, expiresAt: expiresAt.toISOString(), expiresInSeconds: QR_EXPIRY_SECONDS });
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    const subjectResult = await this.subjectBaseRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const sessionsResult = await this.sessionRepo.findActiveBySubject(subjectId);
    if (!sessionsResult.ok) return sessionsResult;

    const results: QRGenerateResult[] = [];
    for (const session of sessionsResult.value) {
      const secondsLeft = Math.floor((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000);
      if (secondsLeft <= 0) continue;
      const payload = JSON.stringify({ sessionId: session.id, token: session.qrToken, sessionNumber: session.sessionNumber });
      const qrDataUrl = await QRCode.toDataURL(payload, { width: 300, margin: 2 });
      results.push({ sessionId: session.id, sessionNumber: session.sessionNumber, qrDataUrl, expiresAt: session.qrExpiresAt.toISOString(), expiresInSeconds: secondsLeft });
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
}
