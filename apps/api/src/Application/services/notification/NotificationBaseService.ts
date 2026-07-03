import type { INotificationBaseService, SendNotificationDto } from "../../../Domain/services/notification/INotificationBaseService";
import type { Notification } from "../../../Domain/models/Notification";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { getOrSet, invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { MessageCode } from "../../../shared/errorCode";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

const UNREAD_TTL = 120;
const unreadKey = (studentId: number) => `notif:unread:${studentId}`;

export class NotificationBaseService implements INotificationBaseService {
  constructor(
    private readonly notificationRepo: INotificationBaseRepository,
    private readonly enrollmentQueryRepo: IEnrollmentQueryRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getAll(_studentId: number): Promise<Result<Notification[]>> {
    return Err("Use getAllPaged", 400);
  }

  async getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    return this.notificationRepo.findAllByStudentPaged(studentId, query);
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    const count = await getOrSet(
      unreadKey(studentId),
      UNREAD_TTL,
      async () => {
        const r = await this.notificationRepo.getUnreadCount(studentId);
        return r.ok ? r.value : 0;
      },
    );
    return Ok(count);
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    const result = await this.notificationRepo.markAllRead(studentId);
    if (result.ok) await invalidate(unreadKey(studentId));
    return result;
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    const result = await this.notificationRepo.markOneRead(notificationId, studentId);
    if (result.ok) await invalidate(unreadKey(studentId));
    return result;
  }

  async send(assistantId: number, dto: SendNotificationDto): Promise<Result<{ sent: number }>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (!access.ok) return Err(access.error, access.statusCode);
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    // Single broadcast record — no fan-out at write time
    const result = await this.notificationRepo.createBroadcast(
      assistantId,
      dto.subjectId,
      "INFO",
      dto.message,
      dto.targetStudentId ?? null,
    );
    if (!result.ok) return Err(result.error, result.statusCode);

    if (dto.targetStudentId) {
      await invalidate(unreadKey(dto.targetStudentId));
      return Ok({ sent: 1 });
    }

    // Invalidate cache for all enrolled students
    const enrolled = await this.enrollmentQueryRepo.findEnrolledStudents(dto.subjectId);
    if (enrolled.ok) {
      await mapWithConcurrency(enrolled.value, 10, (s) => invalidate(unreadKey(s.id)));
      return Ok({ sent: enrolled.value.length });
    }

    return Ok({ sent: 0 });
  }
}
