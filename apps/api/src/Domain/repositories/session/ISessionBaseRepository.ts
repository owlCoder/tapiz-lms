import { Result } from "../../../core/Result";
import { Session } from "../../models/Session";
import { SessionType } from "../../../types";

export interface ISessionBaseRepository {
  findAllBySubject(subjectId: number): Promise<Result<Session[]>>;
  findActiveBySubject(subjectId: number): Promise<Result<Session[]>>;
  findById(id: number): Promise<Result<Session | null>>;
  /** Look up a specific session by number + subject + type — the three-part natural key. */
  findByNumberSubjectAndType(sessionNumber: number, subjectId: number, sessionType: SessionType): Promise<Result<Session | null>>;
  /** Deactivate only the matching type — leaves other types for the same number untouched. */
  deactivateByNumberSubjectAndType(sessionNumber: number, subjectId: number, sessionType: SessionType): Promise<Result<void>>;
  save(session: Partial<Session>): Promise<Result<Session>>;
  update(session: Session): Promise<Result<Session>>;
  countBySubject(subjectId: number): Promise<Result<number>>;
  deleteById(id: number): Promise<Result<void>>;
}