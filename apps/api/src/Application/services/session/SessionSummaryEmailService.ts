import { count, eq } from "drizzle-orm";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { Session } from "../../../Domain/models/Session";
import { db } from "../../../Infrastructure/db/index";
import { attendances } from "../../../Infrastructure/db/schema";

export class SessionSummaryEmailService {
  constructor(
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
    private readonly logger: ILogger,
    private readonly assistantRepo?: IAssistantRepository,
    private readonly emailService?: IEmailService,
  ) {}

  async sendSummaryEmail(assistantId: number, session: Session): Promise<void> {
    if (!this.assistantRepo || !this.emailService) return;

    try {
      const subjectId = session.subject.id;
      const [assistantResult, enrolledResult, presentCount] = await Promise.all([
        this.assistantRepo.findById(assistantId),
        this.subjectEnrollmentRepo.findSubjectStudents(subjectId),
        db
          .select({ total: count() })
          .from(attendances)
          .where(eq(attendances.session_id, session.id))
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
