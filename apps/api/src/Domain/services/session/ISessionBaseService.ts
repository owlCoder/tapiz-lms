import type { Result } from "../../../core/Result";
import type { Session } from "../../models/Session";
import type { QRGenerateResult } from "../../dto/common/QRGenerateResult";

export interface ISessionBaseService {
  generateQR(assistantId: number, subjectId: number, sessionNumber: number): Promise<Result<QRGenerateResult>>;
  getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>>;
  getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>>;
}
