import type { INotificationBaseService, SendNotificationDto } from "../../../Domain/services/notification/INotificationBaseService";
import type { Notification } from "../../../Domain/models/Notification";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { getOrSet, invalidate, invalidateMany } from "../../../Infrastructure/cache/cacheHelper";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { withTimeout } from "../../../shared/withTimeout";
import { MessageCode } from "../../../shared/errorCode";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";
import {
  notificationCategories, notificationChannels, NotificationCategory, NotificationPreference,
  NotificationPreferenceRole, NotificationTargetType,
} from "../../../Domain/models/Notification";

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

  async getAllPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    return this.notificationRepo.findAllByStudentPaged(studentId, query);
  }

  async getUnreadCount(studentId: number): Promise<Result<number>> {
    let cached: Array<string | null> = [null, null];
    try {
      cached = await withTimeout(getValkeyClient().mget(snoozeKey(studentId), unreadKey(studentId)), 250, "notification cache read");
    } catch { /* Known misses: fall back to the DB without retrying the failed cache read. */ }
    // Snooze mutes the badge only (#86). Notifications are still created and still listed, so
    // nothing is lost — the student just isn't nagged during exam week. Checked before the cache
    // read so an active snooze never has to wait out the 120s TTL.
    const snoozed = await this.isSnoozed(studentId, cached[0]);
    if (snoozed) return Ok(0);

    const count = await getOrSet(
      unreadKey(studentId),
      UNREAD_TTL,
      async () => {
        const r = await this.notificationRepo.getUnreadCount(studentId);
        return r.ok ? r.value : 0;
      },
      { cachedValue: cached[1] },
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
    await invalidateMany([unreadKey(studentId), snoozeKey(studentId)]);
    return Ok({ snoozedUntil: until });
  }

  /**
   * Cached: the badge is polled frequently, and `apps/api/CLAUDE.md` forbids adding DB reads to
   * hot paths. Stores the epoch-ms deadline (0 = not snoozed) rather than a boolean, so one
   * cached value stays correct as the deadline passes instead of expiring "snoozed" late.
   * Invalidated explicitly by `setSnooze`.
   */
  private async isSnoozed(studentId: number, cachedValue: string | null): Promise<boolean> {
    const until = await getOrSet(
      snoozeKey(studentId),
      SNOOZE_TTL,
      async () => {
        const r = await this.notificationRepo.getSnoozedUntil(studentId);
        return r.ok && r.value ? r.value.getTime() : 0;
      },
      { cachedValue },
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
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    // Access to the subject does not imply the *target* belongs to it. A targeted notification is
    // delivered on the student id alone (the read side treats `target_student_id` as its own
    // branch, bypassing the enrollment join), so without this an assistant could message any
    // student in any university by id.
    if (dto.targetStudentId) {
      const enrolled = await this.enrollmentChecker.isStudentEnrolled(dto.targetStudentId, dto.subjectId);
      if (!enrolled.ok) return enrolled;
      if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    }

    const category = dto.category ?? "GENERAL";
    if (dto.target) {
      if (!this.targetMatchesCategory(dto.target.type, category)) return ErrCode(MessageCode.INVALID_REQUEST);
      const target = await this.notificationRepo.targetBelongsToSubject(dto.target.type, dto.target.id, dto.subjectId);
      if (!target.ok) return target;
      // Resolving the entity through its subject prevents cross-subject/faculty id probing.
      if (!target.value) return ErrCode(MessageCode.ACCESS_DENIED);
    }

    if (dto.targetStudentId) {
      const canReceive = await this.notificationRepo.canReceiveInApp(dto.targetStudentId, category);
      if (!canReceive.ok) return canReceive;
      if (!canReceive.value) return Ok({ sent: 0 });
    }

    // Single broadcast record — no fan-out at write time
    const result = await this.notificationRepo.createBroadcast(
      assistantId,
      dto.subjectId,
      "INFO",
      dto.message,
      dto.targetStudentId ?? null,
      category,
      dto.target,
    );
    if (!result.ok) return result;

    if (dto.targetStudentId) {
      await invalidate(unreadKey(dto.targetStudentId));
      return Ok({ sent: 1 });
    }

    // Invalidate cache for all enrolled students
    const [enrolled, recipientCount] = await Promise.all([
      this.enrollmentQueryRepo.findEnrolledStudents(dto.subjectId),
      this.notificationRepo.countInAppRecipients(dto.subjectId, category),
    ]);
    if (enrolled.ok) {
      await mapWithConcurrency(enrolled.value, 10, (s) => invalidate(unreadKey(s.id)));
      return recipientCount.ok ? Ok({ sent: recipientCount.value }) : Ok({ sent: 0 });
    }

    return Ok({ sent: 0 });
  }

  async getPreferences(recipientId: number, role: NotificationPreferenceRole): Promise<Result<NotificationPreference[]>> {
    const stored = await this.notificationRepo.getPreferences(recipientId, role);
    if (!stored.ok) return stored;
    const byKey = new Map(stored.value.map((preference) => [`${preference.category}:${preference.channel}`, preference]));
    return Ok(notificationCategories.flatMap((category) => notificationChannels.map((channel) =>
      byKey.get(`${category}:${channel}`) ?? { category, channel, enabled: true },
    )));
  }

  async updatePreferences(recipientId: number, role: NotificationPreferenceRole, preferences: NotificationPreference[]): Promise<Result<NotificationPreference[]>> {
    const updated = await this.notificationRepo.updatePreferences(recipientId, role, preferences);
    if (!updated.ok) return updated;
    if (role === "student" && preferences.some((preference) => preference.channel === "IN_APP")) {
      await invalidate(unreadKey(recipientId));
    }
    return this.getPreferences(recipientId, role);
  }

  private targetMatchesCategory(type: NotificationTargetType, category: NotificationCategory): boolean {
    return (type === "grade" && category === "GRADES")
      || (type === "assignment" && category === "ASSIGNMENTS")
      || (type === "office_hour" && category === "OFFICE_HOURS")
      || (type === "exam" && category === "EXAMS");
  }
}
