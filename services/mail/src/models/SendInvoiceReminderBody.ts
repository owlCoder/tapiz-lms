export interface SendInvoiceReminderBody {
  to: string;
  number: string;
  buyerName?: string | null;
  totalMinor: number;
  currency: string;
  dueDate?: string | null;
  daysOverdue: number;
  /** 1-based reminder number; the template's tone escalates with it. */
  stage: number;
  appName?: string;
}
