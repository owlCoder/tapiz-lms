import type { StudentSessionView } from "../../dto/session/StudentSessionView";
import type { Result } from "../../../shared/result";
import type { Session } from "../../models/Session";
import type { QRGenerateResult } from "../../dto/common/QRGenerateResult";
import type { SessionType } from "../../types";

export interface ISessionBaseService {
  generateQR(assistantId: number, subjectId: number, sessionNumber: number, sessionType?: SessionType): Promise<Result<QRGenerateResult>>;
  rotateQR(assistantId: number, sessionId: number): Promise<Result<QRGenerateResult>>;
  getAllBySubject(assistantId: number, subjectId: number): Promise<Result<Session[]>>;
  getSessionsForStudent(studentId: number, subjectId: number): Promise<Result<StudentSessionView[]>>;
  getActiveBySubject(assistantId: number, subjectId: number): Promise<Result<QRGenerateResult[]>>;
  deleteSession(assistantId: number, sessionId: number): Promise<Result<void>>;
  deactivateSession(assistantId: number, sessionId: number): Promise<Result<void>>;
}
