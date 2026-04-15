import { Result } from "../../../core/Result";
import { Notification } from "../../models/Notification";

export interface INotificationBaseService {
  getAll(studentId: number): Promise<Result<Notification[]>>;
  getUnreadCount(studentId: number): Promise<Result<number>>;
  markAllRead(studentId: number): Promise<Result<void>>;
  markOneRead(notificationId: number, studentId: number): Promise<Result<void>>;
}
