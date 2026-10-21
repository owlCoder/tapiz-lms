import { and, countDistinct, eq } from "drizzle-orm";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { Session } from "../../../Domain/models/Session";
import { db } from "../../../Infrastructure/db/index";
import { attendances, sessions } from "../../../Infrastructure/db/schema";
import type { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";

export class SessionSummaryEmailService {
  constructor(
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
    private readonly logger: ILogger,
    private readonly assistantRepo?: IAssistantRepository,
    private readonly emailService?: IEmailService,
    private readonly notificationRepo?: INotificationBaseRepository,
  ) {}

  async sendSummaryEmail(assistantId: number, session: Session): Promise<void> {
    if (!this.assistantRepo || !this.emailService) return;

    try {
      // Check the category/channel opt-out before any attendance work. This is both a privacy
      // boundary and avoids a needless three-query summary for a staff member who muted email.
      const emailAllowed = this.notificationRepo
        ? await this.notificationRepo.canReceiveEmail(assistantId, "assistant", "GENERAL")
        : { ok: true as const, value: true };
      if (!emailAllowed.ok || !emailAllowed.value) return;

      const subjectId = session.subject.id;
      const [assistantResult, enrolledResult, presentCount] = await Promise.all([
        this.assistantRepo.findById(assistantId),
        this.subjectEnrollmentRepo.findSubjectStudents(subjectId),
        // The term, not this realization: students seen by another assistant holding the same
        // (type, number) term are present, so they are not reported as absent here.
        db
          .select({ total: countDistinct(attendances.student_id) })
          .from(attendances)
          .innerJoin(sessions, eq(attendances.session_id, sessions.id))
          .where(and(
            eq(sessions.subject_id, session.subject.id),
            eq(sessions.sessionType, session.sessionType),
            eq(sessions.sessionNumber, session.sessionNumber),
          ))
          .then((rows) => Number(rows[0].total)),
      ]);

      if (!assistantResult.ok || !enrolledResult.ok) return;
      if (!assistantResult.value.sessionSummaryEmailEnabled) return;

      const totalEnrolled = enrolledResult.value.length;
      await this.emailService.sendSessionSummary(assistantResult.value.email, {
        subjectName: session.subject.name,
        sessionNumber: session.sessionNumber,
        sessionType: session.sessionType,
        presentCount,
        absentCount: Math.max(0, totalEnrolled - presentCount),
        totalEnrolled,
      });
    } catch (e) {
      this.logger.warn("[SessionSummaryEmailService.sendSummaryEmail] failed (fire-and-forget)", {
        assistantId,
        sessionId: session.id,
        error: e,
      });
    }
  }
}
