import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Notification } from "../../models/Notification";

export interface SendNotificationDto {
  subjectId: number;
  message: string;
  targetStudentId?: number;
}

export interface INotificationBaseService {
  getAll(studentId: number): Promise<Result<Notification[]>>;
  getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>>;
  getUnreadCount(studentId: number): Promise<Result<number>>;
  markAllRead(studentId: number): Promise<Result<void>>;
  markOneRead(notificationId: number, studentId: number): Promise<Result<void>>;
  send(assistantId: number, dto: SendNotificationDto): Promise<Result<{ sent: number }>>;
}
