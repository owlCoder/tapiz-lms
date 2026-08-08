import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import {
  Notification, NotificationCategory, NotificationPreference, NotificationPreferenceRole,
  NotificationTarget, NotificationTargetType, NotificationType,
} from "../../models/Notification";

export interface INotificationBaseRepository {
  // Student-facing: returns notifications visible to this student (broadcast + targeted)
  findAllByStudentPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>>;
  getUnreadCount(studentId: number): Promise<Result<number>>;
  markAllRead(studentId: number): Promise<Result<void>>;
  markOneRead(notificationId: number, studentId: number): Promise<Result<void>>;

  /** Snooze (#86): `null` clears it. Only the unread badge is muted; notifications keep arriving. */
  setSnoozedUntil(studentId: number, until: Date | null): Promise<Result<void>>;
  /** Resolves the stored instant, or null when never set / already cleared. */
  getSnoozedUntil(studentId: number): Promise<Result<Date | null>>;

  // Internal creation
  createBroadcast(
    assistantId: number,
    subjectId: number | null,
    type: NotificationType,
    message: string,
    targetStudentId?: number | null,
    category?: NotificationCategory,
    target?: NotificationTarget | null,
  ): Promise<Result<{ id: number }>>;

  targetBelongsToSubject(targetType: NotificationTargetType, targetId: number, subjectId: number): Promise<Result<boolean>>;
  canReceiveInApp(studentId: number, category: NotificationCategory): Promise<Result<boolean>>;
  canReceiveEmail(recipientId: number, role: NotificationPreferenceRole, category: NotificationCategory): Promise<Result<boolean>>;
  countInAppRecipients(subjectId: number, category: NotificationCategory): Promise<Result<number>>;
  getPreferences(recipientId: number, role: NotificationPreferenceRole): Promise<Result<NotificationPreference[]>>;
  updatePreferences(recipientId: number, role: NotificationPreferenceRole, preferences: NotificationPreference[]): Promise<Result<void>>;

  existsUnreadForStudent(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>>;
}
