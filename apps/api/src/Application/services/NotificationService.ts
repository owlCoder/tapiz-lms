import type { INotificationService } from "../../Domain/services/INotificationService";
import type { INotificationRepository } from "../../Domain/repositories/INotificationRepository";
import type { Notification } from "../../Domain/models/Notification";
import { Result, Ok } from "../../core/Result";

export class NotificationService implements INotificationService {
  constructor(private readonly notificationRepo: INotificationRepository) {}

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
