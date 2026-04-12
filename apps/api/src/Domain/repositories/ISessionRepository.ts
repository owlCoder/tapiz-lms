import { Result } from "../../core/Result";
import { Session } from "../../Domain/models/Session";

export interface ISessionRepository {
  findAllBySubject(subjectId: number): Promise<Result<Session[]>>;
  findActiveBySubject(subjectId: number): Promise<Result<Session[]>>;
  findById(id: number): Promise<Result<Session | null>>;
  findByNumberAndSubject(sessionNumber: number, subjectId: number): Promise<Result<Session | null>>;
  deactivateByNumberAndSubject(sessionNumber: number, subjectId: number): Promise<Result<void>>;
  save(session: Partial<Session>): Promise<Result<Session>>;
  update(session: Session): Promise<Result<Session>>;
  countBySubject(subjectId: number): Promise<Result<number>>;
}
