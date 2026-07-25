import type { INotificationBaseService, SendNotificationDto } from "../../../Domain/services/notification/INotificationBaseService";
import type { Notification } from "../../../Domain/models/Notification";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { getOrSet, invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { MessageCode } from "../../../shared/errorCode";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

const UNREAD_TTL = 120;
const unreadKey = (studentId: number) => `notif:unread:${studentId}`;
// Same TTL as the unread count — both are read together on the badge poll, and `setSnooze`
// invalidates this key explicitly, so a longer TTL would only delay a lapsed snooze.
const SNOOZE_TTL = 120;
const snoozeKey = (studentId: number) => `notif:snooze:${studentId}`;

export class NotificationBaseService implements INotificationBaseService {
  constructor(
    private readonly notificationRepo: INotificationBaseRepository,
    private readonly enrollmentQueryRepo: IEnrollmentQueryRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
  ) {}

  async getAll(_studentId: number): Promise<Result<Notification[]>> {
    return Err("Use getAllPaged", 400);
  }

  async getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    return this.notificationRepo.findAllByStudentPaged(studentId, query);
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    // Snooze mutes the badge only (#86). Notifications are still created and still listed, so
    // nothing is lost — the student just isn't nagged during exam week. Checked before the cache
    // read so an active snooze never has to wait out the 120s TTL.
    const snoozed = await this.isSnoozed(studentId);
    if (snoozed) return Ok(0);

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

  async getSnooze(studentId: number): Promise<Result<{ snoozedUntil: Date | null }>> {
    const result = await this.notificationRepo.getSnoozedUntil(studentId);
    if (!result.ok) return result;
    // A lapsed snooze reads as "not snoozed" rather than surfacing a stale past date.
    const until = result.value;
    return Ok({ snoozedUntil: until && until.getTime() > Date.now() ? until : null });
  }

  async setSnooze(studentId: number, until: Date | null): Promise<Result<{ snoozedUntil: Date | null }>> {
    const result = await this.notificationRepo.setSnoozedUntil(studentId, until);
    if (!result.ok) return result;
    // Both caches are 120s; drop them so un-snoozing shows the real number at once.
    await Promise.all([invalidate(unreadKey(studentId)), invalidate(snoozeKey(studentId))]);
    return Ok({ snoozedUntil: until });
  }

  /**
   * Cached: the badge is polled frequently, and `apps/api/CLAUDE.md` forbids adding DB reads to
   * hot paths. Stores the epoch-ms deadline (0 = not snoozed) rather than a boolean, so one
   * cached value stays correct as the deadline passes instead of expiring "snoozed" late.
   * Invalidated explicitly by `setSnooze`.
   */
  private async isSnoozed(studentId: number): Promise<boolean> {
    const until = await getOrSet(
      snoozeKey(studentId),
      SNOOZE_TTL,
      async () => {
        const r = await this.notificationRepo.getSnoozedUntil(studentId);
        return r.ok && r.value ? r.value.getTime() : 0;
      },
    ).catch(() => 0); // Valkey down: fail open (show the badge) rather than mute it.
    return until > Date.now();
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

    // Access to the subject does not imply the *target* belongs to it. A targeted notification is
    // delivered on the student id alone (the read side treats `target_student_id` as its own
    // branch, bypassing the enrollment join), so without this an assistant could message any
    // student in any university by id.
    if (dto.targetStudentId) {
      const enrolled = await this.enrollmentChecker.isStudentEnrolled(dto.targetStudentId, dto.subjectId);
      if (!enrolled.ok) return Err(enrolled.error, enrolled.statusCode);
      if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    }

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
