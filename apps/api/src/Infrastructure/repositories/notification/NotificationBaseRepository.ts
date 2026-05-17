import { eq, and, asc, desc, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { notifications, subjects } from "../../db/schema";
import { Notification, NotificationType } from "../../../Domain/models/Notification";
import { Student } from "../../../Domain/models/Student";
import { Subject } from "../../../Domain/models/Subject";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";

function rowToNotification(row: typeof notifications.$inferSelect, subjectRow?: typeof subjects.$inferSelect | null): Notification {
  const n = Object.assign(new Notification(), row) as Notification;
  n.type = row.type as NotificationType;
  if (subjectRow) n.subject = Object.assign(new Subject(), subjectRow);
  return n;
}

export class NotificationBaseRepository implements INotificationBaseRepository {
  constructor(private readonly db: Db) {}

  async findUnreadByStudent(studentId: number): Promise<Result<Notification[]>> {
    try {
      const rows = await this.db.select({ n: notifications, s: subjects })
        .from(notifications).leftJoin(subjects, eq(notifications.subject_id, subjects.id))
        .where(and(eq(notifications.student_id, studentId), eq(notifications.isRead, false)))
        .orderBy(desc(notifications.createdAt)).limit(20);
      return Ok(rows.map(r => rowToNotification(r.n, r.s)));
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByStudent(studentId: number): Promise<Result<Notification[]>> {
    try {
      const rows = await this.db.select({ n: notifications, s: subjects })
        .from(notifications).leftJoin(subjects, eq(notifications.subject_id, subjects.id))
        .where(eq(notifications.student_id, studentId))
        .orderBy(desc(notifications.createdAt)).limit(50);
      return Ok(rows.map(r => rowToNotification(r.n, r.s)));
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByStudentPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    try {
      const where = eq(notifications.student_id, studentId);
      const [{ total }] = await this.db.select({ total: sql<number>`count(*)::int` }).from(notifications).where(where);
      const rows = await this.db.select({ n: notifications, s: subjects })
        .from(notifications).leftJoin(subjects, eq(notifications.subject_id, subjects.id))
        .where(where).orderBy(desc(notifications.createdAt))
        .limit(query.limit).offset((query.page - 1) * query.limit);
      return Ok({
        data: rows.map(r => rowToNotification(r.n, r.s)),
        total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit),
      });
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    try {
      await this.db.update(notifications).set({ isRead: true })
        .where(and(eq(notifications.student_id, studentId), eq(notifications.isRead, false)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    try {
      await this.db.update(notifications).set({ isRead: true })
        .where(and(eq(notifications.id, notificationId), eq(notifications.student_id, studentId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(student: Student, subject: Subject | undefined, type: NotificationType, message: string): Promise<Result<Notification>> {
    try {
      const [row] = await this.db.insert(notifications).values({
        student_id: student.id, subject_id: subject?.id ?? null, type, message,
      }).returning();
      const n = rowToNotification(row, subject ? Object.assign({}, subject) as any : null);
      if (subject) n.subject = subject;
      return Ok(n);
    } catch {
      return Err("Greška pri kreiranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async existsUnread(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>> {
    try {
      const [{ total }] = await this.db.select({ total: sql<number>`count(*)::int` }).from(notifications)
        .where(and(eq(notifications.student_id, studentId), eq(notifications.subject_id, subjectId), eq(notifications.type, type), eq(notifications.isRead, false)));
      return Ok(total > 0);
    } catch {
      return Err("Greška pri proveri notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createMany(studentIds: number[], subjectId: number | null, type: NotificationType, message: string): Promise<Result<number>> {
    if (studentIds.length === 0) return Ok(0);
    try {
      const values = studentIds.map(sid => ({ student_id: sid, subject_id: subjectId, type, message }));
      await this.db.insert(notifications).values(values);
      return Ok(studentIds.length);
    } catch {
      return Err("Greška pri slanju obaveštenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
