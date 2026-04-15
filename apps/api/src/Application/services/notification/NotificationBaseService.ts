import type { INotificationBaseService } from "../../../Domain/services/notification/INotificationBaseService";
import type { Notification } from "../../../Domain/models/Notification";
import { Result, Ok } from "../../../core/Result";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";

export class NotificationBaseService implements INotificationBaseService {
  constructor(private readonly notificationRepo: INotificationBaseRepository) {}

  async getAll(studentId: number): Promise<Result<Notification[]>> {
    return this.notificationRepo.findAllByStudent(studentId);
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    const result = await this.notificationRepo.findUnreadByStudent(studentId);
    if (!result.ok) return result;
    return Ok(result.value.length);
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    return this.notificationRepo.markAllRead(studentId);
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    return this.notificationRepo.markOneRead(notificationId, studentId);
  }
}
