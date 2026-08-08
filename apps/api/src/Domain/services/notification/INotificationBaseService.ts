import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Notification, NotificationCategory, NotificationPreference, NotificationPreferenceRole, NotificationTarget } from "../../models/Notification";

export interface SendNotificationDto {
  subjectId: number;
  message: string;
  targetStudentId?: number;
  category?: NotificationCategory;
  target?: NotificationTarget | null;
}

export interface INotificationBaseService {
  getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>>;
  getUnreadCount(studentId: number): Promise<Result<number>>;
  markAllRead(studentId: number): Promise<Result<void>>;
  markOneRead(notificationId: number, studentId: number): Promise<Result<void>>;
  send(assistantId: number, dto: SendNotificationDto): Promise<Result<{ sent: number }>>;

  /** Current snooze (#86); resolves `null` once the deadline has passed. */
  getSnooze(studentId: number): Promise<Result<{ snoozedUntil: Date | null }>>;
  /** Sets or (with `null`) clears the snooze. Only the unread badge is muted. */
  setSnooze(studentId: number, until: Date | null): Promise<Result<{ snoozedUntil: Date | null }>>;
  getPreferences(recipientId: number, role: NotificationPreferenceRole): Promise<Result<NotificationPreference[]>>;
  updatePreferences(recipientId: number, role: NotificationPreferenceRole, preferences: NotificationPreference[]): Promise<Result<NotificationPreference[]>>;
}
