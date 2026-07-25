import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Notification, NotificationType } from "../../models/Notification";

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
  ): Promise<Result<{ id: number }>>;

  existsUnreadForStudent(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>>;
}
