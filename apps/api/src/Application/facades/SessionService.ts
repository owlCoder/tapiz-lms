import { ISessionBaseService } from "../../Domain/services/session/ISessionBaseService";
import { Result } from "../../core/Result";
import { Session } from "../../Domain/models/Session";
import { QRGenerateResult } from "../../Domain/dto/common/QRGenerateResult";
import { ISessionService } from "../../Domain/services/facades/ISesssionService";

export class SessionServiceFacade implements ISessionService {
  constructor(private readonly baseService: ISessionBaseService) {}

  async generateQR(assistantId: number, subjectId: number, sessionNumber: number): Promise<Result<QRGenerateResult>> {
    return this.baseService.generateQR(assistantId, subjectId, sessionNumber);
  }

  async getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>> {
    return this.baseService.getAllBySubject(assistantId, subjectId);
  }

  async getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>> {
    return this.baseService.getActiveBySubject(assistantId, subjectId);
  }
}