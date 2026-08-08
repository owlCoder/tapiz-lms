import type {
  DigestRecipientRow,
  IDigestRepository,
  StudentDigestRecipientRow,
} from "../../../Domain/repositories/digest/IDigestRepository";
import type { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import type {
  IEmailService,
  StaffDigestRecipient,
  StudentDigestRecipient,
} from "../../../Domain/ports/IEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { DIGEST_PERIOD_DAYS, type DigestRunCadence } from "../../../Domain/models/DigestCadence";
import type { DigestRunResultDto } from "../../../Domain/dto/reports/DigestRunResultDto";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mapSettledWithConcurrency } from "../../../shared/mapWithConcurrency";

/**
 * Digest cron (#71) — successor to the staff-only, weekly-only `WeeklyDigestService`.
 *
 * One run handles one cadence (`daily` or `weekly`) for both audiences. Driven by an external cron
 * per cadence, not a timer: there is no persistent worker on Vercel, so "daily" means a daily cron
 * hitting an endpoint.
 *
 * ── Cadence is not just a schedule ──────────────────────────────────────────────────────────────
 * The daily digest is NOT the weekly one sent seven times as often. Re-sending an identical
 * seven-day roll-up every morning is spam, and it trains people to filter the digest — after which
 * the weekly one they actually wanted goes unread too. So:
 *   • weekly (staff) keeps the existing roll-up: every subject, its attendance rate, its at-risk count.
 *   • daily (staff) is exception-only: only subjects that actually held a session yesterday, and it
 *     drops the ones with nothing to flag. A quiet day produces no email at all.
 *
 * ── Suppression ─────────────────────────────────────────────────────────────────────────────────
 * A recipient with nothing to report is dropped before the mail call, at every level. An email that
 * says "nothing happened" on a recurring schedule is the fastest way to get the whole feature muted,
 * so the run would rather send zero mail than send filler.
 *
 * ── Batching ────────────────────────────────────────────────────────────────────────────────────
 * Recipients go to the mail service in chunks of <=100, ONE request per chunk. The mail service
 * rate-limits per IP and every LMS call shares a single egress IP, so a per-recipient send would
 * burn the budget and starve 2FA / password-reset mail behind it.
 *
 * ── Serverless ──────────────────────────────────────────────────────────────────────────────────
 * Everything is awaited before the caller responds — Vercel freezes the function once the response
 * is sent, so nothing may be left in flight. Each audience is walked with a keyset cursor over `id`
 * in pages of `RECIPIENT_PAGE_SIZE`, bounded by `MAX_RECIPIENT_PAGES`, so the whole audience is
 * reached rather than only its first page.
 */

/** One request per this many recipients. Matches the mail service's own per-batch ceiling. */
const MAIL_BATCH_SIZE = 100;

/**
 * How many recipients are fetched per page while walking an audience.
 *
 * The walk is a keyset cursor over `id`, so every recipient is reached across successive pages
 * within the same run. This is NOT a cap on the audience: a bare `LIMIT` with no cursor makes
 * truncation deterministic, which sounds safe but means the same first N recipients are served by
 * every run and recipient N+1 is starved forever.
 */
const RECIPIENT_PAGE_SIZE = 500;

/**
 * Upper bound on pages per audience per run, so one invocation still cannot run past the function
 * timeout. Reaching it is logged as a warning — at 500/page it means an audience above 10k, well
 * beyond today's user counts, and the signal that the digest needs sharding across invocations
 * rather than silently dropping the tail.
 */
const MAX_RECIPIENT_PAGES = 20;

/** How far ahead a student digest looks for deadlines, per cadence. */
const DEADLINE_WINDOW_DAYS: Record<DigestRunCadence, number> = {
  // A daily digest that only warns about today is useless for anything needing preparation, so it
  // looks two days out — enough to act on, short enough that the same item is not repeated all week.
  daily: 2,
  weekly: 7,
};

/**
 * Concurrent report builds per page. Each build is a cold cache miss issuing ~3 queries, so this is
 * the real ceiling on connections this cron holds: the pool is `max: 1` per warm instance against a
 * 20-connection tier shared with live request traffic, and the digest is background work that must
 * never be the reason a student's scan or login cannot get a connection.
 */
const REPORT_BUILD_CONCURRENCY = 5;

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Accumulated send outcome across every page of one audience. */
interface DispatchTotals {
  sent: number;
  failed: number;
}

export class DigestService {
  constructor(
    private readonly digestRepo: IDigestRepository,
    private readonly reportService: IReportBaseService,
    private readonly emailService: IEmailService,
    private readonly logger: ILogger,
    /** Settings-screen URL for the in-mail opt-out. Absent simply omits the note. */
    private readonly preferencesUrl?: string | null,
  ) {}

  async sendDigests(cadence: DigestRunCadence): Promise<Result<DigestRunResultDto>> {
    try {
      const [staff, student] = await Promise.all([
        this.sendStaffDigests(cadence),
        this.sendStudentDigests(cadence),
      ]);

      if (!staff.ok && !student.ok) return staff;

      return Ok({
        cadence,
        staffSent: staff.ok ? staff.value.sent : 0,
        staffFailed: staff.ok ? staff.value.failed : 0,
        studentsSent: student.ok ? student.value.sent : 0,
        studentsFailed: student.ok ? student.value.failed : 0,
      });
    } catch (e) {
      this.logger.error("[DigestService.sendDigests] failed", { cadence, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  // ── Audience walk ─────────────────────────────────────────────────────────────────────────────

  /**
   * Walks one audience page by page via a keyset cursor and sends each page before fetching the next.
   *
   * Paging is what keeps the tail of the audience from being starved: the previous revision issued a
   * single capped query, so recipient 501 was deterministically skipped by every run. Sending per page
   * (rather than accumulating everything and sending once at the end) also keeps peak memory flat and
   * means a mid-walk DB error still delivers the pages already built.
   *
   * Every page is awaited — the function is frozen once the response is sent.
   */
  private async walkAudience<R extends { id: number }, P extends { to: string }>(
    cadence: DigestRunCadence,
    fetchPage: (afterId?: number) => Promise<Result<R[]>>,
    buildPayloads: (recipients: R[]) => Promise<Result<P[]>>,
    send: (batch: P[]) => Promise<{ sent: number; failed: { to: string; error: string }[] }>,
  ): Promise<Result<DispatchTotals>> {
    const totals: DispatchTotals = { sent: 0, failed: 0 };
    let afterId: number | undefined;

    for (let page = 0; page < MAX_RECIPIENT_PAGES; page++) {
      const recipientsResult = await fetchPage(afterId);
      // A failure on the first page has produced nothing, so it is the run's result. A failure
      // partway through still has delivered mail, so it is reported as a partial success instead.
      if (!recipientsResult.ok) {
        if (page === 0) return recipientsResult;
        this.logger.warn("[DigestService] recipient page failed mid-walk, keeping earlier pages", {
          cadence,
          page,
          error: recipientsResult.error,
        });
        return Ok(totals);
      }

      const recipients = recipientsResult.value;
      if (recipients.length === 0) return Ok(totals);

      const payloadsResult = await buildPayloads(recipients);
      if (!payloadsResult.ok) {
        if (page === 0) return payloadsResult;
        this.logger.warn("[DigestService] payload build failed mid-walk, keeping earlier pages", {
          cadence,
          page,
          error: payloadsResult.error,
        });
        return Ok(totals);
      }

      const pageTotals = await this.dispatch(payloadsResult.value, send);
      totals.sent += pageTotals.sent;
      totals.failed += pageTotals.failed;

      // A short page is the last page; only advance the cursor when a full one came back.
      if (recipients.length < RECIPIENT_PAGE_SIZE) return Ok(totals);
      afterId = recipients[recipients.length - 1].id;

      if (page === MAX_RECIPIENT_PAGES - 1) {
        this.logger.warn("[DigestService] page ceiling reached, audience tail not served this run", {
          cadence,
          pages: MAX_RECIPIENT_PAGES,
          lastId: afterId,
        });
      }
    }

    return Ok(totals);
  }

  // ── Staff ─────────────────────────────────────────────────────────────────────────────────────

  private async sendStaffDigests(cadence: DigestRunCadence): Promise<Result<DispatchTotals>> {
    return this.walkAudience(
      cadence,
      (afterId) => this.digestRepo.findStaffRecipients(cadence, RECIPIENT_PAGE_SIZE, afterId),
      (recipients) => this.buildStaffPayloads(cadence, recipients),
      (batch) => this.emailService.sendStaffDigestBatch(cadence, batch, this.preferencesUrl),
    );
  }

  private async buildStaffPayloads(
    cadence: DigestRunCadence,
    recipients: DigestRecipientRow[],
  ): Promise<Result<StaffDigestRecipient[]>> {
    const periodDays = DIGEST_PERIOD_DAYS[cadence];

    /*
     * Bounded fan-out, NOT `Promise.allSettled` over the whole page.
     *
     * `buildReport` caches per assistant (`report:<id>:<days>`), so a page of distinct recipients is
     * a page of distinct keys: singleflight collapses nothing and every one is a cold miss issuing
     * ~3 queries. At `RECIPIENT_PAGE_SIZE = 500` that was ~1500 queries in flight from a single
     * invocation, against a `pg` Pool with `max: 1` and a 20-connection tier ceiling shared with
     * live traffic — and `sendDigests` runs both audiences at once, so it doubled up.
     *
     * Fully sequential would be safe but does not fit the budget: `vercel.json` caps the function at
     * `maxDuration: 60`, and one page alone is 500 x ~3 serial round-trips. At even 30ms a query that
     * is ~45s for the first page of one audience, before the walk's remaining pages. A small window
     * keeps the pool healthy while still overlapping latency, matching `CONCURRENCY_LIMIT` in
     * `SubjectTemplateService` / `MaterialArchiveService`.
     *
     * `mapSettledWithConcurrency`, not the plain variant: bounding a fan-out with `Promise.all`
     * semantics would turn one assistant's broken report into a page where nobody gets mail.
     */
    const built = await mapSettledWithConcurrency(recipients, REPORT_BUILD_CONCURRENCY, async (assistant) => {
      const reportResult = await this.reportService.buildReport(assistant.id, periodDays);
      if (!reportResult.ok) return null;

      // Only subjects that actually held a session in the period. This is the suppression that
      // makes a daily cadence tolerable: on a day with no teaching, every subject drops out and
      // the assistant gets no email.
      const subjects = reportResult.value.filter((r) => r.totalSessions > 0);
      if (subjects.length === 0) return null;

      const payload: StaffDigestRecipient = {
        to: assistant.email,
        subjects: subjects.map((s) => ({
          subjectName: s.subjectName,
          totalSessions: s.totalSessions,
          avgAttendancePct: s.avgAttendancePct,
          studentsAtRiskCount: s.studentsAtRisk.length,
        })),
      };
      return payload;
    });

    const payloads: StaffDigestRecipient[] = [];
    built.forEach((outcome, i) => {
      if (outcome.status === "fulfilled") {
        if (outcome.value) payloads.push(outcome.value);
      } else {
        this.logger.warn("[DigestService] staff digest build failed for one assistant", {
          assistantId: recipients[i].id,
          cadence,
          error: outcome.reason,
        });
      }
    });

    return Ok(payloads);
  }

  // ── Students ──────────────────────────────────────────────────────────────────────────────────

  private async sendStudentDigests(cadence: DigestRunCadence): Promise<Result<DispatchTotals>> {
    return this.walkAudience(
      cadence,
      (afterId) => this.digestRepo.findStudentRecipients(cadence, RECIPIENT_PAGE_SIZE, afterId),
      (recipients) => this.buildStudentPayloads(cadence, recipients),
      (batch) => this.emailService.sendStudentDigestBatch(cadence, batch, this.preferencesUrl),
    );
  }

  private async buildStudentPayloads(
    cadence: DigestRunCadence,
    recipients: StudentDigestRecipientRow[],
  ): Promise<Result<StudentDigestRecipient[]>> {
    const studentIds = recipients.map((r) => r.id);

    /*
     * Two set-based queries per page, not two per student. A student digest is a different
     * artefact from the staff one: attendance rates and at-risk rosters are neither actionable for a
     * student nor theirs to see. What a student needs is "what do I owe, and how did I do".
     */
    const [deadlinesResult, gradesResult, preferencesResult] = await Promise.all([
      this.digestRepo.findUpcomingDeadlines(studentIds, DEADLINE_WINDOW_DAYS[cadence]),
      this.digestRepo.findRecentGrades(studentIds, DIGEST_PERIOD_DAYS[cadence]),
      this.digestRepo.findEmailPreferences
        ? this.digestRepo.findEmailPreferences("student", studentIds)
        : Promise.resolve(Ok([])),
    ]);
    if (!deadlinesResult.ok) return deadlinesResult;
    if (!gradesResult.ok) return gradesResult;
    if (!preferencesResult.ok) return preferencesResult;

    const deadlinesByStudent = new Map<number, StudentDigestRecipient["deadlines"]>();
    for (const row of deadlinesResult.value) {
      const list = deadlinesByStudent.get(row.studentId) ?? [];
      list.push({ subjectName: row.subjectName, title: row.title, closesAt: row.closesAt.toISOString() });
      deadlinesByStudent.set(row.studentId, list);
    }

    const gradesByStudent = new Map<number, StudentDigestRecipient["grades"]>();
    for (const row of gradesResult.value) {
      const list = gradesByStudent.get(row.studentId) ?? [];
      list.push({
        subjectName: row.subjectName,
        columnName: row.columnName,
        points: row.points,
        maxPoints: row.maxPoints,
      });
      gradesByStudent.set(row.studentId, list);
    }

    const preferenceByStudent = new Map<number, Map<string, boolean>>();
    for (const preference of preferencesResult.value) {
      const entries = preferenceByStudent.get(preference.recipientId) ?? new Map<string, boolean>();
      entries.set(preference.category, preference.enabled);
      preferenceByStudent.set(preference.recipientId, entries);
    }

    const payloads: StudentDigestRecipient[] = [];
    for (const recipient of recipients) {
      const preferences = preferenceByStudent.get(recipient.id);
      const deadlines = preferences?.get("ASSIGNMENTS") === false ? [] : deadlinesByStudent.get(recipient.id) ?? [];
      const grades = preferences?.get("GRADES") === false ? [] : gradesByStudent.get(recipient.id) ?? [];
      // Suppression: nothing due and nothing graded means there is nothing worth an email.
      if (deadlines.length === 0 && grades.length === 0) continue;
      payloads.push({ to: recipient.email, firstName: recipient.firstName, deadlines, grades });
    }

    return Ok(payloads);
  }

  // ── Dispatch ──────────────────────────────────────────────────────────────────────────────────

  /**
   * Sends payloads in <=100-recipient batches, one request each, and tolerates a batch failing.
   *
   * A mail-service error (5xx, timeout, network) is caught per batch and counted as failed rather
   * than thrown: one unreachable batch must not abort a run that still has other batches — and,
   * for a two-audience run, must not take the other audience's mail down with it. Every send is
   * awaited before returning, because the function is frozen once the response goes out.
   */
  private async dispatch<T extends { to: string }>(
    payloads: T[],
    send: (batch: T[]) => Promise<{ sent: number; failed: { to: string; error: string }[] }>,
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    for (const batch of chunk(payloads, MAIL_BATCH_SIZE)) {
      try {
        const result = await send(batch);
        sent += result.sent;
        failed += result.failed.length;
      } catch (e) {
        failed += batch.length;
        this.logger.warn("[DigestService] digest batch failed", { size: batch.length, error: e });
      }
    }

    return { sent, failed };
  }
}
