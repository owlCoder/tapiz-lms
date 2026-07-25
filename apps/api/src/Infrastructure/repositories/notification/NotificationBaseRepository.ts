import { eq, and, or, isNull, sql, desc } from "drizzle-orm";
import type { Db } from "../../db/index";
import { notifications, notificationReads, students, subjects, studentSubjects } from "../../db/schema";
import { Notification, NotificationType } from "../../../Domain/models/Notification";
import { Subject } from "../../../Domain/models/Subject";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";

function rowToNotification(
  row: typeof notifications.$inferSelect,
  isRead: boolean,
  subjectRow?: typeof subjects.$inferSelect | null,
): Notification {
  const n = new Notification();
  n.id = row.id;
  n.type = row.type as NotificationType;
  n.message = row.message;
  n.isRead = isRead;
  n.assistantId = row.assistant_id;
  n.targetStudentId = row.target_student_id;
  n.createdAt = row.createdAt;
  if (subjectRow) n.subject = Object.assign(new Subject(), subjectRow);
  return n;
}

// A student can see a notification if:
//  - it is targeted at them (target_student_id = studentId), OR
//  - it is a broadcast (target_student_id IS NULL) and they are enrolled in the subject.
//
// Implemented as a LEFT JOIN on student_subjects instead of a correlated EXISTS subquery
// so the planner can use the index on (student_id, subject_id) as a hash join rather
// than evaluating a subquery per row.
function visibleToStudent(studentId: number) {
  return or(
    eq(notifications.target_student_id, studentId),
    and(
      isNull(notifications.target_student_id),
      sql`${studentSubjects.student_id} IS NOT NULL`,
    ),
  );
}

// JOIN condition used alongside visibleToStudent — must be applied as a leftJoin.
const enrollmentJoin = (studentId: number) =>
  and(
    eq(studentSubjects.subject_id, notifications.subject_id),
    eq(studentSubjects.student_id, studentId),
  );

export class NotificationBaseRepository implements INotificationBaseRepository {
  constructor(private readonly db: Db) {}

  async findAllByStudentPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    try {
      const visible = visibleToStudent(studentId);
      const [{ total }] = await this.db
        .select({ total: sql<number>`count(distinct ${notifications.id})::int` })
        .from(notifications)
        .leftJoin(studentSubjects, enrollmentJoin(studentId))
        .where(visible);

      const rows = await this.db
        .select({
          n: notifications,
          s: subjects,
          readAt: notificationReads.readAt,
        })
        .from(notifications)
        .leftJoin(studentSubjects, enrollmentJoin(studentId))
        .leftJoin(subjects, eq(notifications.subject_id, subjects.id))
        .leftJoin(
          notificationReads,
          and(
            eq(notificationReads.notification_id, notifications.id),
            eq(notificationReads.student_id, studentId),
          ),
        )
        .where(visible)
        .orderBy(desc(notifications.createdAt))
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);

      return Ok({
        data: rows.map((r) => rowToNotification(r.n, r.readAt != null, r.s)),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      });
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    try {
      const visible = visibleToStudent(studentId);
      const [{ count }] = await this.db
        .select({ count: sql<number>`count(distinct ${notifications.id})::int` })
        .from(notifications)
        .leftJoin(studentSubjects, enrollmentJoin(studentId))
        .leftJoin(
          notificationReads,
          and(
            eq(notificationReads.notification_id, notifications.id),
            eq(notificationReads.student_id, studentId),
          ),
        )
        .where(and(visible, isNull(notificationReads.readAt)));
      return Ok(count);
    } catch {
      return Err("Greška pri brojanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    try {
      // Single INSERT ... SELECT: mark every visible-unread notification read in one round-trip.
      // Avoids pulling all unread ids into the app (unbounded SELECT) then a second bulk INSERT.
      // DISTINCT guards against the broadcast LEFT JOIN producing duplicate notification ids.
      await this.db.execute(sql`
        INSERT INTO notification_reads (notification_id, student_id)
        SELECT DISTINCT n.id, ${studentId}
        FROM notifications n
        LEFT JOIN student_subjects ss
          ON ss.subject_id = n.subject_id AND ss.student_id = ${studentId}
        LEFT JOIN notification_reads nr
          ON nr.notification_id = n.id AND nr.student_id = ${studentId}
        WHERE nr."readAt" IS NULL
          AND (
            n.target_student_id = ${studentId}
            OR (n.target_student_id IS NULL AND ss.student_id IS NOT NULL)
          )
        ON CONFLICT DO NOTHING
      `);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    try {
      await this.db
        .insert(notificationReads)
        .values({ notification_id: notificationId, student_id: studentId })
        .onConflictDoNothing();
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createBroadcast(
    assistantId: number,
    subjectId: number | null,
    type: NotificationType,
    message: string,
    targetStudentId?: number | null,
  ): Promise<Result<{ id: number }>> {
    try {
      const [row] = await this.db
        .insert(notifications)
        .values({ assistant_id: assistantId, subject_id: subjectId, type, message, target_student_id: targetStudentId ?? null })
        .returning({ id: notifications.id });
      return Ok({ id: row.id });
    } catch {
      return Err("Greška pri kreiranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async existsUnreadForStudent(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>> {
    try {
      const [{ count }] = await this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .leftJoin(
          notificationReads,
          and(
            eq(notificationReads.notification_id, notifications.id),
            eq(notificationReads.student_id, studentId),
          ),
        )
        .where(
          and(
            eq(notifications.subject_id, subjectId),
            eq(notifications.type, type),
            or(
              eq(notifications.target_student_id, studentId),
              isNull(notifications.target_student_id),
            ),
            isNull(notificationReads.readAt),
          ),
        );
      return Ok(count > 0);
    } catch {
      return Err("Greška pri proveri notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setSnoozedUntil(studentId: number, until: Date | null): Promise<Result<void>> {
    try {
      await this.db.update(students)
        .set({ notificationsSnoozedUntil: until })
        .where(eq(students.id, studentId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri odlaganju obaveštenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getSnoozedUntil(studentId: number): Promise<Result<Date | null>> {
    try {
      const [row] = await this.db
        .select({ until: students.notificationsSnoozedUntil })
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1);
      return Ok(row?.until ?? null);
    } catch {
      return Err("Greška pri učitavanju podešavanja obaveštenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
