import { INotificationService } from "../../Domain/services/facades/INotificationService";
import { INotificationBaseService, SendNotificationDto } from "../../Domain/services/notification/INotificationBaseService";
import { Result } from "../../shared/result";
import { Notification } from "../../Domain/models/Notification";
import { PageQuery, PageResult } from "../../shared/pagination";

export class NotificationServiceFacade implements INotificationService {
  constructor(private readonly baseService: INotificationBaseService) {}

  getAll(studentId: number): Promise<Result<Notification[]>> {
    return this.baseService.getAll(studentId);
  }

  getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    return this.baseService.getAllPaged(studentId, query);
  }

  getUnreadCount(studentId: number): Promise<Result<number>> {
    return this.baseService.getUnreadCount(studentId);
  }

  markAllRead(studentId: number): Promise<Result<void>> {
    return this.baseService.markAllRead(studentId);
  }

  markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    return this.baseService.markOneRead(notificationId, studentId);
  }

  send(assistantId: number, dto: SendNotificationDto): Promise<Result<{ sent: number }>> {
    return this.baseService.send(assistantId, dto);
  }
}
