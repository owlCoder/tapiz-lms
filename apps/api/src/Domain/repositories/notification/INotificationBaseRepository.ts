import { Result } from "../../../core/Result";
import { Notification, NotificationType } from "../../models/Notification";
import { Student } from "../../models/Student";
import { Subject } from "../../models/Subject";

export interface INotificationBaseRepository {
  findUnreadByStudent(studentId: number): Promise<Result<Notification[]>>;
  findAllByStudent(studentId: number): Promise<Result<Notification[]>>;
  markAllRead(studentId: number): Promise<Result<void>>;
  markOneRead(notificationId: number, studentId: number): Promise<Result<void>>;
  create(student: Student, subject: Subject | undefined, type: NotificationType, message: string): Promise<Result<Notification>>;
  existsUnread(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>>;
}
