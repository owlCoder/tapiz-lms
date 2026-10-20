import type { StudentSessionView } from "../../dto/session/StudentSessionView";
import { Result } from "../../../shared/result";
import { Session } from "../../models/Session";
import { SessionType } from "../../types";

export interface ISessionBaseRepository {
  findAllBySubject(subjectId: number): Promise<Result<Session[]>>;
  findActiveBySubject(subjectId: number): Promise<Result<Session[]>>;
  findById(id: number): Promise<Result<Session | null>>;
  /** Look up a specific session by number + subject + assistant + type — the four-part natural key. */
  /** The held occurrence of a numbered class on one day (Europe/Belgrade), if it was opened already. */
  findOccurrence(sessionNumber: number, subjectId: number, assistantId: number, sessionType: SessionType, heldOn: string): Promise<Result<Session | null>>;
  /** Deactivate only the matching assistant+type — leaves other assistants'/types' rows for the same number untouched. */
  deactivateByNumberSubjectAssistantAndType(sessionNumber: number, subjectId: number, assistantId: number, sessionType: SessionType): Promise<Result<void>>;
  save(session: Partial<Session>): Promise<Result<Session>>;
  update(session: Session): Promise<Result<Session>>;
  /** QR rotation: writes only the token. The student session list never shows it, so its cache stays valid. */
  updateQrToken(sessionId: number, qrToken: string): Promise<Result<void>>;
  countBySubject(subjectId: number): Promise<Result<number>>;
  /** Student-facing session list for a subject, served from a shared per-subject cache. */
  findStudentViewBySubject(subjectId: number): Promise<Result<StudentSessionView[]>>;
  deleteById(id: number): Promise<Result<void>>;
}
