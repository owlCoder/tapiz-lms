import { eq, and, or, isNull, sql, desc } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  notifications, notificationReads, notificationPreferences, students, subjects, studentSubjects,
  scoreSheets, practicalActivities, officeHoursSlots, examTerms,
} from "../../db/schema";
import {
  Notification, NotificationCategory, NotificationPreference,
  NotificationPreferenceRole, NotificationTarget, NotificationTargetType, NotificationType,
} from "../../../Domain/models/Notification";
import { Subject } from "../../../Domain/models/Subject";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { repoTry } from "../repoTry";

export function rowToNotification(
  row: typeof notifications.$inferSelect,
  isRead: boolean,
  subjectRow?: typeof subjects.$inferSelect | null,
): Notification {
  const n = new Notification();
  n.id = row.id;
  n.type = row.type as NotificationType;
  n.category = (row.category ?? "GENERAL") as NotificationCategory;
  n.message = row.message;
  n.isRead = isRead;
  n.assistantId = row.assistant_id;
  n.targetStudentId = row.target_student_id;
  n.target = row.target_type && row.target_id
    ? { type: row.target_type as NotificationTargetType, id: row.target_id }
    : null;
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

/** A disabled preference hides the item at read time, retaining broadcast fan-out as one row. */
function inAppEnabledForStudent(studentId: number) {
  return sql`NOT EXISTS (
    SELECT 1 FROM notification_preferences np
    WHERE np.recipient_id = ${studentId}
      AND np.recipient_role = 'student'
      AND np.channel = 'IN_APP'
      AND np.enabled = FALSE
      AND np.category = COALESCE(${notifications.category}, 'GENERAL')
  )`;
}

// JOIN condition used alongside visibleToStudent — must be applied as a leftJoin.
const enrollmentJoin = (studentId: number) =>
  and(
    eq(studentSubjects.subject_id, notifications.subject_id),
    eq(studentSubjects.student_id, studentId),
  );

export class NotificationBaseRepository implements INotificationBaseRepository {
  constructor(private readonly db: Db) {}

  findAllByStudentPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    return repoTry("NotificationBaseRepository.findAllByStudentPaged", MessageCode.INTERNAL_ERROR, async () => {
      const visible = visibleToStudent(studentId);
      const [{ total }] = await this.db
        .select({ total: sql<number>`count(distinct ${notifications.id})::int` })
        .from(notifications)
        .leftJoin(studentSubjects, enrollmentJoin(studentId))
        .where(and(visible, inAppEnabledForStudent(studentId)));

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
        .where(and(visible, inAppEnabledForStudent(studentId)))
        .orderBy(desc(notifications.createdAt))
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);

      return {
        data: rows.map((r) => rowToNotification(r.n, r.readAt != null, r.s)),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      };
    });
  }

  getUnreadCount(studentId: number): Promise<Result<number>> {
    return repoTry("NotificationBaseRepository.getUnreadCount", MessageCode.INTERNAL_ERROR, async () => {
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
        .where(and(visible, inAppEnabledForStudent(studentId), isNull(notificationReads.readAt)));
      return count;
    });
  }

  markAllRead(studentId: number): Promise<Result<void>> {
    return repoTry("NotificationBaseRepository.markAllRead", MessageCode.INTERNAL_ERROR, async () => {
      // Single INSERT ... SELECT: mark every visible-unread notification read in one round-trip.
      // Avoids pulling all unread ids into the app (unbounded SELECT) then a second bulk INSERT.
      // DISTINCT guards against the broadcast LEFT JOIN producing duplicate notification ids.
      await this.db.execute(sql`
        INSERT INTO notification_reads (notification_id, student_id)
        SELECT DISTINCT n.id, ${studentId}::integer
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
          AND NOT EXISTS (
            SELECT 1 FROM notification_preferences np
            WHERE np.recipient_id = ${studentId}
              AND np.recipient_role = 'student'
              AND np.channel = 'IN_APP'
              AND np.enabled = FALSE
              AND np.category = COALESCE(n.category, 'GENERAL')
          )
        ON CONFLICT DO NOTHING
      `);
      return;
    });
  }

  markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    return repoTry("NotificationBaseRepository.markOneRead", MessageCode.INTERNAL_ERROR, async () => {
      // Never create a read receipt for an id the student cannot currently see. Aside from
      // tightening ownership, this stops a guessed id from pre-marking a future subject broadcast.
      await this.db.execute(sql`
        INSERT INTO notification_reads (notification_id, student_id)
        SELECT DISTINCT n.id, ${studentId}::integer
        FROM notifications n
        LEFT JOIN student_subjects ss
          ON ss.subject_id = n.subject_id AND ss.student_id = ${studentId}
        WHERE n.id = ${notificationId}
          AND (
            n.target_student_id = ${studentId}
            OR (n.target_student_id IS NULL AND ss.student_id IS NOT NULL)
          )
          AND NOT EXISTS (
            SELECT 1 FROM notification_preferences np
            WHERE np.recipient_id = ${studentId}
              AND np.recipient_role = 'student'
              AND np.channel = 'IN_APP'
              AND np.enabled = FALSE
              AND np.category = COALESCE(n.category, 'GENERAL')
          )
        ON CONFLICT DO NOTHING
      `);
      return;
    });
  }

  async createBroadcast(
    assistantId: number,
    subjectId: number | null,
    type: NotificationType,
    message: string,
    targetStudentId?: number | null,
    category: NotificationCategory = "GENERAL",
    target?: NotificationTarget | null,
  ): Promise<Result<{ id: number }>> {
    try {
      const [row] = await this.db
        .insert(notifications)
        .values({
          assistant_id: assistantId,
          subject_id: subjectId,
          type,
          category,
          message,
          target_student_id: targetStudentId ?? null,
          target_type: target?.type ?? null,
          target_id: target?.id ?? null,
        })
        .returning({ id: notifications.id });
      return Ok({ id: row.id });
    } catch (e) {
      getAppLogger().error("[NotificationBaseRepository.createBroadcast]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  targetBelongsToSubject(targetType: NotificationTargetType, targetId: number, subjectId: number): Promise<Result<boolean>> {
    return repoTry("NotificationBaseRepository.targetBelongsToSubject", MessageCode.INTERNAL_ERROR, async () => {
      if (targetType === "grade") {
        const [row] = await this.db.select({ id: scoreSheets.id }).from(scoreSheets)
          .where(and(eq(scoreSheets.id, targetId), eq(scoreSheets.subject_id, subjectId))).limit(1);
        return row != null;
      }
      if (targetType === "assignment") {
        const [row] = await this.db.select({ id: practicalActivities.id }).from(practicalActivities)
          .where(and(eq(practicalActivities.id, targetId), eq(practicalActivities.subject_id, subjectId))).limit(1);
        return row != null;
      }
      if (targetType === "office_hour") {
        const [row] = await this.db.select({ id: officeHoursSlots.id }).from(officeHoursSlots)
          .where(and(eq(officeHoursSlots.id, targetId), eq(officeHoursSlots.subjectId, subjectId))).limit(1);
        return row != null;
      }
      const [row] = await this.db.select({ id: examTerms.id }).from(examTerms)
        .where(and(eq(examTerms.id, targetId), eq(examTerms.subject_id, subjectId))).limit(1);
      return row != null;
    });
  }

  canReceiveInApp(studentId: number, category: NotificationCategory): Promise<Result<boolean>> {
    return repoTry("NotificationBaseRepository.canReceiveInApp", MessageCode.INTERNAL_ERROR, async () => {
      const [preference] = await this.db.select({ enabled: notificationPreferences.enabled })
        .from(notificationPreferences)
        .where(and(
          eq(notificationPreferences.recipient_id, studentId),
          eq(notificationPreferences.recipient_role, "student"),
          eq(notificationPreferences.category, category),
          eq(notificationPreferences.channel, "IN_APP"),
        )).limit(1);
      return preference?.enabled ?? true;
    });
  }

  canReceiveEmail(recipientId: number, role: NotificationPreferenceRole, category: NotificationCategory): Promise<Result<boolean>> {
    return repoTry("NotificationBaseRepository.canReceiveEmail", MessageCode.INTERNAL_ERROR, async () => {
      const [preference] = await this.db.select({ enabled: notificationPreferences.enabled })
        .from(notificationPreferences)
        .where(and(
          eq(notificationPreferences.recipient_id, recipientId),
          eq(notificationPreferences.recipient_role, role),
          eq(notificationPreferences.category, category),
          eq(notificationPreferences.channel, "EMAIL"),
        )).limit(1);
      return preference?.enabled ?? true;
    });
  }

  countInAppRecipients(subjectId: number, category: NotificationCategory): Promise<Result<number>> {
    return repoTry("NotificationBaseRepository.countInAppRecipients", MessageCode.INTERNAL_ERROR, async () => {
      const [{ count }] = await this.db.select({ count: sql<number>`count(*)::int` })
        .from(studentSubjects)
        .leftJoin(notificationPreferences, and(
          eq(notificationPreferences.recipient_id, studentSubjects.student_id),
          eq(notificationPreferences.recipient_role, "student"),
          eq(notificationPreferences.category, category),
          eq(notificationPreferences.channel, "IN_APP"),
        ))
        .where(and(eq(studentSubjects.subject_id, subjectId), or(isNull(notificationPreferences.enabled), eq(notificationPreferences.enabled, true))));
      return count;
    });
  }

  getPreferences(recipientId: number, role: NotificationPreferenceRole): Promise<Result<NotificationPreference[]>> {
    return repoTry("NotificationBaseRepository.getPreferences", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({
        category: notificationPreferences.category,
        channel: notificationPreferences.channel,
        enabled: notificationPreferences.enabled,
      }).from(notificationPreferences).where(and(
        eq(notificationPreferences.recipient_id, recipientId),
        eq(notificationPreferences.recipient_role, role),
      ));
      return rows as NotificationPreference[];
    });
  }

  updatePreferences(recipientId: number, role: NotificationPreferenceRole, preferences: NotificationPreference[]): Promise<Result<void>> {
    return repoTry("NotificationBaseRepository.updatePreferences", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.insert(notificationPreferences).values(preferences.map((preference) => ({
          recipient_id: recipientId,
          recipient_role: role,
          category: preference.category,
          channel: preference.channel,
          enabled: preference.enabled,
          updatedAt: new Date(),
        }))).onConflictDoUpdate({
          target: [
            notificationPreferences.recipient_id,
            notificationPreferences.recipient_role,
            notificationPreferences.category,
            notificationPreferences.channel,
          ],
          set: { enabled: sql`EXCLUDED.enabled`, updatedAt: sql`NOW()` },
        });
      return;
    });
  }

  existsUnreadForStudent(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>> {
    return repoTry("NotificationBaseRepository.existsUnreadForStudent", MessageCode.INTERNAL_ERROR, async () => {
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
      return count > 0;
    });
  }

  setSnoozedUntil(studentId: number, until: Date | null): Promise<Result<void>> {
    return repoTry("NotificationBaseRepository.setSnoozedUntil", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(students)
        .set({ notificationsSnoozedUntil: until })
        .where(eq(students.id, studentId));
      return;
    });
  }

  getSnoozedUntil(studentId: number): Promise<Result<Date | null>> {
    return repoTry("NotificationBaseRepository.getSnoozedUntil", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({ until: students.notificationsSnoozedUntil })
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1);
      return row?.until ?? null;
    });
  }
}
