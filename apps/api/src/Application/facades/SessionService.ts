import { ISessionBaseService } from "../../Domain/services/session/ISessionBaseService";
import { Result } from "../../shared/result";
import { Session } from "../../Domain/models/Session";
import { QRGenerateResult } from "../../Domain/dto/common/QRGenerateResult";
import { ISessionService } from "../../Domain/services/facades/ISessionService";
import { SessionType } from "../../Domain/types";

export class SessionServiceFacade implements ISessionService {
  constructor(private readonly baseService: ISessionBaseService) {}

  generateQR(assistantId: number, subjectId: number, sessionNumber: number, sessionType?: SessionType): Promise<Result<QRGenerateResult>> {
    return this.baseService.generateQR(assistantId, subjectId, sessionNumber, sessionType);
  }

  rotateQR(assistantId: number, sessionId: number): Promise<Result<QRGenerateResult>> {
    return this.baseService.rotateQR(assistantId, sessionId);
  }

  getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>> {
    return this.baseService.getAllBySubject(assistantId, subjectId);
  }

  getSessionsForStudent(studentId: number, subjectId: number): Promise<Result<Session[]>> {
    return this.baseService.getSessionsForStudent(studentId, subjectId);
  }

  getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    return this.baseService.getActiveBySubject(assistantId, subjectId);
  }

  deleteSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    return this.baseService.deleteSession(assistantId, sessionId);
  }

  deactivateSession(assistantId: number, sessionId: number): Promise<Result<void>> {
    return this.baseService.deactivateSession(assistantId, sessionId);
  }
}
