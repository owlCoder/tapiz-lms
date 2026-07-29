import { eq, and, asc, gt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { sessions, subjects, assistants } from "../../db/schema";
import { Session } from "../../../Domain/models/Session";
import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { SessionType } from "../../../Domain/types";
import { rowToSubject, rowToAssistant } from "../shared/domainRowMappers";

function rowToSession(row: typeof sessions.$inferSelect, subject?: Subject, assistant?: Assistant): Session {
  const s = Object.assign(new Session(), row);
  if (subject) s.subject = subject;
  if (assistant) s.assistant = assistant;
  return s;
}

export class SessionBaseRepository implements ISessionBaseRepository {
  constructor(private readonly db: Db) {}

  async findActiveBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(and(eq(sessions.subject_id, subjectId), eq(sessions.isActive, true), gt(sessions.qrExpiresAt, sql`NOW()`)))
        .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType));
      return Ok(rows.map(r => rowToSession(r.session, r.subject ? rowToSubject(r.subject) : undefined, r.assistant ? rowToAssistant(r.assistant) : undefined)));
    } catch {
      return Err("Greska pri ucitavanju aktivnih termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(sessions.subject_id, subjectId))
        .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType));
      return Ok(rows.map(r => rowToSession(r.session, r.subject ? rowToSubject(r.subject) : undefined, r.assistant ? rowToAssistant(r.assistant) : undefined)));
    } catch {
      return Err("Greska pri ucitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Session | null>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects, assistant: assistants })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(sessions.id, id)).limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(rowToSession(rows[0].session, rows[0].subject ? rowToSubject(rows[0].subject) : undefined, rows[0].assistant ? rowToAssistant(rows[0].assistant) : undefined));
    } catch {
      return Err("Greska pri ucitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByNumberSubjectAssistantAndType(sessionNumber: number, subjectId: number, assistantId: number, sessionType: SessionType): Promise<Result<Session | null>> {
    try {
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
        ))
        .limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(rowToSession(rows[0].session, rows[0].subject ? rowToSubject(rows[0].subject) : undefined, rows[0].assistant ? rowToAssistant(rows[0].assistant) : undefined));
    } catch {
      return Err("Greska pri pretrazi termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deactivateByNumberSubjectAssistantAndType(sessionNumber: number, subjectId: number, assistantId: number, sessionType: SessionType): Promise<Result<void>> {
    try {
      await this.db.update(sessions).set({ isActive: false })
        .where(and(
          eq(sessions.sessionNumber, sessionNumber),
          eq(sessions.subject_id, subjectId),
          eq(sessions.assistant_id, assistantId),
          eq(sessions.sessionType, sessionType),
        ));
      return Ok(undefined);
    } catch {
      return Err("Greska pri deaktivaciji termina", StatusByCode[ErrorCode.INTERNAL]);
    }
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
        subject_id: subjectId,
        assistant_id: assistantId,
      };
      const [row] = await this.db.insert(sessions).values(insert).returning();
      const result = rowToSession(row);
      if (data.subject) result.subject = data.subject;
      if (data.assistant) result.assistant = data.assistant;
      return Ok(result);
    } catch {
      return Err("Greska pri cuvanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(session: Session): Promise<Result<Session>> {
    try {
      await this.db.update(sessions).set({
        qrToken: session.qrToken, qrExpiresAt: session.qrExpiresAt,
        isActive: session.isActive, sessionType: session.sessionType,
        sessionNumber: session.sessionNumber,
        // Only written when the caller set it. `update()` is shared by QR rotation and
        // deactivation, neither of which is a re-open, and spreading `undefined` here would let
        // drizzle leave the column untouched for those two while `generateQR` advances it.
        ...(session.lastOpenedAt ? { lastOpenedAt: session.lastOpenedAt } : {}),
      }).where(eq(sessions.id, session.id));
      return Ok(session);
    } catch {
      return Err("Greska pri azuriranju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countBySubject(subjectId: number): Promise<Result<number>> {
    try {
      const [{ total }] = await this.db.select({ total: sql<number>`count(*)::int` }).from(sessions).where(eq(sessions.subject_id, subjectId));
      return Ok(total);
    } catch {
      return Err("Greska pri brojanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteById(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(sessions).where(eq(sessions.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greska pri brisanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
