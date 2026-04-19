import type { INotificationBaseService } from "../../../Domain/services/notification/INotificationBaseService";
import type { Notification } from "../../../Domain/models/Notification";
import { Result, Ok } from "../../../core/Result";
import { PageQuery, PageResult } from "../../../core/pagination";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";

export class NotificationBaseService implements INotificationBaseService {
  constructor(private readonly notificationRepo: INotificationBaseRepository) {}

  async getAll(studentId: number): Promise<Result<Notification[]>> {
    return this.notificationRepo.findAllByStudent(studentId);
  }

  async getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    return this.notificationRepo.findAllByStudentPaged(studentId, query);
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    const count = await getOrSet(
      `notif:unread:${studentId}`,
      120,
      async () => {
        const result = await this.notificationRepo.findUnreadByStudent(studentId);
        if (!result.ok) return 0;
        return result.value.length;
      }
    );
    return Ok(count);
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    return this.notificationRepo.markAllRead(studentId);
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    return this.notificationRepo.markOneRead(notificationId, studentId);
  }
}
