import { eq, and, asc, gt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { sessions, subjects, assistants } from "../../db/schema";
import { Session } from "../../../Domain/models/Session";
import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { SessionType } from "../../../Domain/types";
import { rowToSubject, rowToAssistant } from "../shared/domainRowMappers";
import { repoTry } from "../repoTry";
import { deleteAndReturn, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";
import type { StudentSessionView } from "../../../Domain/dto/session/StudentSessionView";
import { getSubjectSessionsCached, invalidateSubjectSessions } from "../../cache/subjectSessionsCache";
import { mysqlDate } from "../shared/mysqlDates";
import { belgradeDate } from "../../../shared/localDate";

function rowToSession(row: typeof sessions.$inferSelect, subject?: Subject, assistant?: Assistant): Session {
  const s = Object.assign(new Session(), row);
  if (subject) s.subject = subject;
  if (assistant) s.assistant = assistant;
  return s;
}

export class SessionBaseRepository implements ISessionBaseRepository {
  constructor(private readonly db: Db) {}

  findActiveBySubject(subjectId: number): Promise<Result<Session[]>> {
    return repoTry("SessionBaseRepository.findActiveBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(and(eq(sessions.subject_id, subjectId), eq(sessions.isActive, true), gt(sessions.qrExpiresAt, sql`NOW()`)))
        .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType), asc(sessions.id));
      return rows.map(r => rowToSession(r.session, r.subject ? rowToSubject(r.subject) : undefined, r.assistant ? rowToAssistant(r.assistant) : undefined));
    });
  }

  findAllBySubject(subjectId: number): Promise<Result<Session[]>> {
    return repoTry("SessionBaseRepository.findAllBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(sessions.subject_id, subjectId))
        .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType), asc(sessions.id));
      return rows.map(r => rowToSession(r.session, r.subject ? rowToSubject(r.subject) : undefined, r.assistant ? rowToAssistant(r.assistant) : undefined));
    });
  }

  findStudentViewBySubject(subjectId: number): Promise<Result<StudentSessionView[]>> {
    return repoTry("SessionBaseRepository.findStudentViewBySubject", MessageCode.INTERNAL_ERROR, () =>
      getSubjectSessionsCached(subjectId, async () => {
        const rows = await this.db
          .select({
            id: sessions.id, sessionNumber: sessions.sessionNumber, sessionType: sessions.sessionType,
            isActive: sessions.isActive, createdAt: sessions.createdAt,
            assistantId: assistants.id, firstName: assistants.firstName, lastName: assistants.lastName,
          })
          .from(sessions)
          .innerJoin(assistants, eq(sessions.assistant_id, assistants.id))
          .where(eq(sessions.subject_id, subjectId))
          .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType), asc(sessions.id));
        return rows.map((r) => ({
          id: r.id, sessionNumber: r.sessionNumber, sessionType: r.sessionType as SessionType,
          isActive: r.isActive, createdAt: mysqlDate(r.createdAt).toISOString(),
          assistant: { id: r.assistantId, firstName: r.firstName, lastName: r.lastName },
        }));
      }));
  }

  findById(id: number): Promise<Result<Session | null>> {
    return repoTry("SessionBaseRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(sessions.id, id)).limit(1);
      if (!rows[0]) return null;
      return rowToSession(rows[0].session, rows[0].subject ? rowToSubject(rows[0].subject) : undefined, rows[0].assistant ? rowToAssistant(rows[0].assistant) : undefined);
    });
  }

  findOccurrence(sessionNumber: number, subjectId: number, assistantId: number, sessionType: SessionType, heldOn: string): Promise<Result<Session | null>> {
    return repoTry("SessionBaseRepository.findOccurrence", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(and(
          eq(sessions.sessionNumber, sessionNumber),
          eq(sessions.subject_id, subjectId),
          eq(sessions.assistant_id, assistantId),
          eq(sessions.sessionType, sessionType),
          eq(sessions.heldOn, heldOn),
        ))
        .limit(1);
      if (!rows[0]) return null;
      return rowToSession(rows[0].session, rows[0].subject ? rowToSubject(rows[0].subject) : undefined, rows[0].assistant ? rowToAssistant(rows[0].assistant) : undefined);
    });
  }

  deactivateByNumberSubjectAssistantAndType(sessionNumber: number, subjectId: number, assistantId: number, sessionType: SessionType): Promise<Result<void>> {
    return repoTry("SessionBaseRepository.deactivateByNumberSubjectAssistantAndType", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(sessions).set({ isActive: false })
        .where(and(
          eq(sessions.sessionNumber, sessionNumber),
          eq(sessions.subject_id, subjectId),
          eq(sessions.assistant_id, assistantId),
          eq(sessions.sessionType, sessionType),
        ));
      await invalidateSubjectSessions(subjectId);
      return;
    });
  }

  async save(data: Partial<Session>): Promise<Result<Session>> {
    const subjectId = data.subject?.id ?? (data as unknown as { subject_id?: number }).subject_id;
    if (!subjectId) return ErrCode(MessageCode.SUBJECT_REQUIRED);
    const assistantId = data.assistant?.id ?? (data as unknown as { assistant_id?: number }).assistant_id;
    if (!assistantId) return ErrCode(MessageCode.ASSISTANT_REQUIRED);

    try {
      const insert: typeof sessions.$inferInsert = {
        sessionNumber: data.sessionNumber!,
        qrToken: data.qrToken!,
        qrExpiresAt: data.qrExpiresAt!,
        isActive: data.isActive ?? true,
        sessionType: data.sessionType ?? "Racunarske vezbe",
        // A fresh session is being opened right now, so the two timestamps coincide here. They
        // diverge on re-open, which is why the heatmap reads this one.
        lastOpenedAt: data.lastOpenedAt ?? new Date(),
        heldOn: data.heldOn ?? belgradeDate(),
        subject_id: subjectId,
        assistant_id: assistantId,
      };
      const row = await insertAndReturn(this.db, sessions, insert);
      await invalidateSubjectSessions(subjectId);
      const result = rowToSession(row);
      if (data.subject) result.subject = data.subject;
      if (data.assistant) result.assistant = data.assistant;
      return Ok(result);
    } catch (e) {
      getAppLogger().error("[SessionBaseRepository.save]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  update(session: Session): Promise<Result<Session>> {
    return repoTry("SessionBaseRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updated = await updateAndReturn(this.db, sessions, {
        qrToken: session.qrToken, qrExpiresAt: session.qrExpiresAt,
        isActive: session.isActive, sessionType: session.sessionType,
        sessionNumber: session.sessionNumber,
        // Only written when the caller set it. `update()` is shared by QR rotation and
        // deactivation, neither of which is a re-open, and spreading `undefined` here would let
        // drizzle leave the column untouched for those two while `generateQR` advances it.
        ...(session.lastOpenedAt ? { lastOpenedAt: session.lastOpenedAt } : {}),
      }, eq(sessions.id, session.id));
      if (updated[0]) await invalidateSubjectSessions(updated[0].subject_id);
      return session;
    });
  }

  updateQrToken(sessionId: number, qrToken: string): Promise<Result<void>> {
    return repoTry("SessionBaseRepository.updateQrToken", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(sessions).set({ qrToken }).where(eq(sessions.id, sessionId));
    });
  }

  countBySubject(subjectId: number): Promise<Result<number>> {
    return repoTry("SessionBaseRepository.countBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const [{ total }] = await this.db.select({ total: sql<number>`count(*)` }).from(sessions).where(eq(sessions.subject_id, subjectId));
      return total;
    });
  }

  deleteById(id: number): Promise<Result<void>> {
    return repoTry("SessionBaseRepository.deleteById", MessageCode.INTERNAL_ERROR, async () => {
      const deleted = await deleteAndReturn(this.db, sessions, eq(sessions.id, id));
      if (deleted[0]) await invalidateSubjectSessions(deleted[0].subject_id);
      return;
    });
  }
}
