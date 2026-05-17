import type { INotificationBaseService, SendNotificationDto } from "../../../Domain/services/notification/INotificationBaseService";
import type { Notification } from "../../../Domain/models/Notification";
import { Result, Ok, Err } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export class NotificationBaseService implements INotificationBaseService {
  constructor(
    private readonly notificationRepo: INotificationBaseRepository,
    private readonly enrollmentQueryRepo: IEnrollmentQueryRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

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

  async send(assistantId: number, dto: SendNotificationDto): Promise<Result<{ sent: number }>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (!access.ok) return Err(access.error, access.statusCode);
    if (!access.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    if (dto.targetStudentId) {
      const count = await this.notificationRepo.createMany([dto.targetStudentId], dto.subjectId, "INFO", dto.message);
      if (!count.ok) return Err(count.error, count.statusCode);
      return Ok({ sent: count.value });
    }

    const enrolled = await this.enrollmentQueryRepo.findEnrolledStudents(dto.subjectId);
    if (!enrolled.ok) return Err(enrolled.error, enrolled.statusCode);
    if (enrolled.value.length === 0) return Ok({ sent: 0 });

    const studentIds = enrolled.value.map(s => s.id);
    const count = await this.notificationRepo.createMany(studentIds, dto.subjectId, "INFO", dto.message);
    if (!count.ok) return Err(count.error, count.statusCode);
    return Ok({ sent: count.value });
  }
}
