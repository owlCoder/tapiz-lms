import type { Result } from "@shared/result";
import type { Session } from "@Domain/models/Session";
import type { QRGenerateResult } from "@Domain/dto/common/QRGenerateResult";
import type { SessionType } from "@Domain/types";

export interface ISessionBaseService {
  generateQR(assistantId: number, subjectId: number, sessionNumber: number, sessionType?: SessionType): Promise<Result<QRGenerateResult>>;
  rotateQR(assistantId: number, sessionId: number): Promise<Result<QRGenerateResult>>;
  getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>>;
  getSessionsForStudent(studentId: number, subjectId: number): Promise<Result<Session[]>>;
  getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>>;
  deleteSession(assistantId: number, sessionId: number): Promise<Result<void>>;
  deactivateSession(assistantId: number, sessionId: number): Promise<Result<void>>;
}
