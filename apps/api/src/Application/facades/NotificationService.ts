import { INotificationService } from "../../Domain/services/facades/INotificationService";
import { INotificationBaseService } from "../../Domain/services/notification/INotificationBaseService";
import { Result } from "../../core/Result";
import { Notification } from "../../Domain/models/Notification";

export class NotificationServiceFacade implements INotificationService {
  constructor(private readonly baseService: INotificationBaseService) {}

  async getAll(studentId: number): Promise<Result<Notification[]>> {
    return this.baseService.getAll(studentId);
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    return this.baseService.getUnreadCount(studentId);
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    return this.baseService.markAllRead(studentId);
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    return this.baseService.markOneRead(notificationId, studentId);
  }
}