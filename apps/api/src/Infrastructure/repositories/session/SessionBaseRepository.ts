import { eq, and, asc, gt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { sessions, subjects } from "../../db/schema";
import { Session } from "../../../Domain/models/Session";
import { Subject } from "../../../Domain/models/Subject";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import { SessionType } from "../../../Domain/types";

function rowToSession(row: typeof sessions.$inferSelect, subject?: Subject): Session {
  const s = Object.assign(new Session(), row);
  if (subject) s.subject = subject;
  return s;
}

function rowToSubject(row: typeof subjects.$inferSelect): Subject {
  return Object.assign(new Subject(), row);
}

export class SessionBaseRepository implements ISessionBaseRepository {
  constructor(private readonly db: Db) {}

  async findActiveBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(and(eq(sessions.subject_id, subjectId), eq(sessions.isActive, true), gt(sessions.qrExpiresAt, sql`NOW()`)))
        .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType));
      return Ok(rows.map(r => rowToSession(r.session, r.subject ? rowToSubject(r.subject) : undefined)));
    } catch {
      return Err("GreÅ¡ka pri uÄitavanju aktivnih termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(eq(sessions.subject_id, subjectId))
        .orderBy(asc(sessions.sessionNumber), asc(sessions.sessionType));
      return Ok(rows.map(r => rowToSession(r.session, r.subject ? rowToSubject(r.subject) : undefined)));
    } catch {
      return Err("GreÅ¡ka pri uÄitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Session | null>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(eq(sessions.id, id)).limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(rowToSession(rows[0].session, rows[0].subject ? rowToSubject(rows[0].subject) : undefined));
    } catch {
      return Err("GreÅ¡ka pri uÄitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByNumberSubjectAndType(sessionNumber: number, subjectId: number, sessionType: SessionType): Promise<Result<Session | null>> {
    try {
      const rows = await this.db
        .select({ session: sessions, subject: subjects })
        .from(sessions)
        .leftJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(and(eq(sessions.sessionNumber, sessionNumber), eq(sessions.subject_id, subjectId), eq(sessions.sessionType, sessionType)))
        .limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(rowToSession(rows[0].session, rows[0].subject ? rowToSubject(rows[0].subject) : undefined));
    } catch {
      return Err("GreÅ¡ka pri pretrazi termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deactivateByNumberSubjectAndType(sessionNumber: number, subjectId: number, sessionType: SessionType): Promise<Result<void>> {
    try {
      await this.db.update(sessions).set({ isActive: false })
        .where(and(eq(sessions.sessionNumber, sessionNumber), eq(sessions.subject_id, subjectId), eq(sessions.sessionType, sessionType)));
      return Ok(undefined);
    } catch {
      return Err("GreÅ¡ka pri deaktivaciji termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(data: Partial<Session>): Promise<Result<Session>> {
    const subjectId = data.subject?.id ?? (data as unknown as { subject_id?: number }).subject_id;
    if (!subjectId) return Err("Predmet je obavezan", StatusByCode[ErrorCode.VALIDATION]);

    try {
      const insert: typeof sessions.$inferInsert = {
        sessionNumber: data.sessionNumber!,
        qrToken: data.qrToken!,
        qrExpiresAt: data.qrExpiresAt!,
        isActive: data.isActive ?? true,
        sessionType: data.sessionType ?? "RaÄunarske veÅ¾be",
        subject_id: subjectId,
      };
      const [row] = await this.db.insert(sessions).values(insert).returning();
      const result = rowToSession(row);
      if (data.subject) result.subject = data.subject;
      return Ok(result);
    } catch {
      return Err("GreÅ¡ka pri Äuvanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(session: Session): Promise<Result<Session>> {
    try {
      await this.db.update(sessions).set({
        qrToken: session.qrToken, qrExpiresAt: session.qrExpiresAt,
        isActive: session.isActive, sessionType: session.sessionType,
        sessionNumber: session.sessionNumber,
      }).where(eq(sessions.id, session.id));
      return Ok(session);
    } catch {
      return Err("GreÅ¡ka pri aÅ¾uriranju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countBySubject(subjectId: number): Promise<Result<number>> {
    try {
      const [{ total }] = await this.db.select({ total: sql<number>`count(*)::int` }).from(sessions).where(eq(sessions.subject_id, subjectId));
      return Ok(total);
    } catch {
      return Err("GreÅ¡ka pri brojanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteById(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(sessions).where(eq(sessions.id, id));
      return Ok(undefined);
    } catch {
      return Err("GreÅ¡ka pri brisanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}


