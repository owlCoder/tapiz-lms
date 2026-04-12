import { Result } from "../../core/Result";
import { Notification, NotificationType } from "../../Domain/models/Notification";
import { Student } from "../../Domain/models/Student";
import { Subject } from "../../Domain/models/Subject";

export interface INotificationRepository {
  findUnreadByStudent(studentId: number): Promise<Result<Notification[]>>;
  findAllByStudent(studentId: number): Promise<Result<Notification[]>>;
  markAllRead(studentId: number): Promise<Result<void>>;
  markOneRead(notificationId: number, studentId: number): Promise<Result<void>>;
  create(student: Student, subject: Subject | undefined, type: NotificationType, message: string): Promise<Result<Notification>>;
  existsUnread(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>>;
}
