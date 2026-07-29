import { Ok, type Result } from "../../../shared/result";
import type { Invoice } from "../../../Domain/models/Invoice";
import type { IInvoiceRepository } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { InvoiceMailClient } from "./InvoiceMailClient";

/**
 * Days past the due date at which each reminder goes out. Index 0 is the first reminder, so an
 * invoice at `dunningStage = n` is waiting for `DUNNING_SCHEDULE[n]`.
 *
 * Three notices spread over a month is the common commercial pattern: a gentle nudge while it is
 * plausibly an oversight, a firmer one, then a final notice. There is deliberately no fourth —
 * past that point the answer is a human conversation, not another automated email.
 */
export const DUNNING_SCHEDULE = [7, 14, 30] as const;

/** Bounds one cron run. Well above realistic overdue volume, but caps a pathological run. */
const MAX_PER_RUN = 200;

export interface DunningRunResult {
  /** Reminders actually sent (mail accepted AND the stage bump committed). */
  sent: number;
  /** Candidates that were due a reminder but could not be sent. */
  failed: number;
}

export class InvoiceDunningService {
  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    private readonly logger: ILogger,
    private readonly mailClient?: InvoiceMailClient,
  ) {}

  /**
   * Sends the next due reminder for every overdue invoice. Idempotent per stage: the stage is
   * advanced conditionally, so a second run on the same day sends nothing.
   */
  async run(now = new Date()): Promise<Result<DunningRunResult>> {
    if (!this.mailClient?.isEnabled()) return Ok({ sent: 0, failed: 0 });

    // Only invoices already past the earliest reminder offset can possibly be due.
    const earliestDueDate = isoDate(addDays(now, -DUNNING_SCHEDULE[0]));
    const candidates = await this.invoiceRepo.findOverdueForDunning(earliestDueDate, MAX_PER_RUN);
    if (!candidates.ok) return candidates;

    let sent = 0;
    let failed = 0;

    for (const invoice of candidates.value) {
      const stage = invoice.dunningStage;
      // Every scheduled reminder has already gone out; nothing further is automated.
      if (stage >= DUNNING_SCHEDULE.length) continue;
      if (!invoice.buyerEmail || !invoice.dueDate) continue;

      const daysOverdue = daysBetween(invoice.dueDate, now);
      if (daysOverdue < DUNNING_SCHEDULE[stage]) continue;

      /*
       * Mail first, then the stage bump. The reverse order would mean a failed send still
       * consumed the stage and the customer silently never gets that reminder. This way a
       * failure leaves the stage untouched and the next run retries it — at the cost of a
       * possible duplicate if the bump fails after a successful send, which is the far better
       * failure to have.
       */
      try {
        await this.mailClient.sendReminder(invoice.buyerEmail, invoice, daysOverdue, stage + 1);
      } catch (error) {
        this.logger.error(`Slanje opomene nije uspelo za fakturu ${invoice.number ?? invoice.id}`, error);
        failed += 1;
        continue;
      }

      const advanced = await this.invoiceRepo.advanceDunningStage(invoice.id, stage, now);
      if (!advanced.ok) {
        this.logger.error(`Opomena poslata ali stage nije upisan za fakturu ${invoice.id}`, advanced.error);
        failed += 1;
        continue;
      }
      // `false` means a concurrent run or a payment got there first — not an error, and not
      // something to count as sent by this run.
      if (advanced.value) sent += 1;
    }

    return Ok({ sent, failed });
  }

  /** Overdue invoices that still have a scheduled reminder pending — for the admin dashboard. */
  async listPending(now = new Date()): Promise<Result<Invoice[]>> {
    const earliestDueDate = isoDate(addDays(now, -DUNNING_SCHEDULE[0]));
    const candidates = await this.invoiceRepo.findOverdueForDunning(earliestDueDate, MAX_PER_RUN);
    if (!candidates.ok) return candidates;
    return Ok(candidates.value.filter((invoice) => invoice.dunningStage < DUNNING_SCHEDULE.length));
  }
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Whole days from a `YYYY-MM-DD` due date to `now`. Negative before the due date. */
function daysBetween(dueDate: string, now: Date): number {
  const due = new Date(`${dueDate}T00:00:00.000Z`);
  const today = new Date(`${isoDate(now)}T00:00:00.000Z`);
  return Math.round((today.getTime() - due.getTime()) / 86_400_000);
}
