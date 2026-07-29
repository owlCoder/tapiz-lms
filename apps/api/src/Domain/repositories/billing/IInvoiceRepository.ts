import type { Invoice, InvoiceWithLines, SellerSnapshot } from "../../models/Invoice";
import type { CreateInvoiceLineDto, InvoiceListQueryDto } from "../../dto/billing/invoiceDtos";
import type { LicenseBoundType } from "../../models/License";
import type { Result } from "../../../shared/result";

export interface CreateInvoiceData {
  licenseId?: number | null;
  boundType: LicenseBoundType | null;
  boundId: number | null;
  plan?: string | null;
  durationDays?: number | null;
  buyerName?: string | null;
  buyerLegalName?: string | null;
  buyerAddress?: string | null;
  buyerCity?: string | null;
  buyerCountry?: string | null;
  buyerPib?: string | null;
  buyerVatId?: string | null;
  buyerRegistrationNo?: string | null;
  buyerEmail?: string | null;
  currency: string;
  vatRateBps: number;
  subtotalMinor: number;
  vatMinor: number;
  totalMinor: number;
  notes?: string | null;
  issuedBy?: number | null;
  // već izračunate stavke (money helper)
  lines: Array<CreateInvoiceLineDto & {
    lineSubtotalMinor: number;
    lineVatMinor: number;
    lineTotalMinor: number;
  }>;
}

/** Parametri prelaska nacrt → izdato; numbering + status flip se rade atomično u repo-u. */
export interface IssueInvoiceData {
  invoiceId: number;
  year: number;
  issueDate: string;
  supplyDate: string;
  dueDate: string;
  sellerSnapshot: SellerSnapshot;
}

export interface CreditNoteData extends CreateInvoiceData {
  creditNoteOfId: number;
  sellerSnapshot: SellerSnapshot;
}

export interface MonthlyRevenueBucket {
  month: string; // "YYYY-MM"
  paidTotalMinor: number;
  paidCount: number;
  issuedTotalMinor: number;
  issuedCount: number;
}

export interface RevenueBreakdownRow {
  key: string | null;
  paidTotalMinor: number;
  paidCount: number;
}

export interface RevenueAnalyticsRaw {
  months: MonthlyRevenueBucket[];
  byPlan: RevenueBreakdownRow[];
  byBoundType: RevenueBreakdownRow[];
  outstandingTotalMinor: number;
  outstandingCount: number;
  overdueTotalMinor: number;
  overdueCount: number;
  allTimePaidTotalMinor: number;
  recentPaid: Invoice[];
}

/** Seats used (subjects created) vs. the binding's license seat limit (`max_subjects`), one faculty at a time. */
export interface SeatUsageRow {
  subjectsUsed: number;
  maxSubjects: number | null;
}

export interface IInvoiceRepository {
  list(query?: InvoiceListQueryDto): Promise<Result<Invoice[]>>;
  /** Raw grouped aggregates for the `billingAnalytics` route — `fromMonth` is inclusive, `"YYYY-MM-01"`. */
  getRevenueAnalytics(fromMonth: string, recentLimit: number): Promise<Result<RevenueAnalyticsRaw>>;
  /**
   * Subjects created for a faculty vs. its active license's seat (`maxSubjects`) limit — same
   * query `FacultyAnalyticsRepository.getKpiSummary` uses for its health-score "license
   * utilization" input, reused here for the faculty-manager cost dashboard.
   */
  getFacultySeatUsage(facultyId: number): Promise<Result<SeatUsageRow>>;
  findById(id: number): Promise<Result<Invoice | null>>;
  findByIdWithLines(id: number): Promise<Result<InvoiceWithLines | null>>;
  createDraft(data: CreateInvoiceData): Promise<Result<InvoiceWithLines>>;
  /** Izmena nacrta: update polja + zameni stavke (atomično). Samo za status 'draft'. */
  updateDraft(id: number, data: CreateInvoiceData): Promise<Result<InvoiceWithLines>>;
  /**
   * Atomično: dodeli sledeći broj za godinu + flip na 'issued' + datumi + seller.
   * Conditional on the row still being 'draft'; returns `Ok(null)` (not an error) if a
   * concurrent call already issued/changed it, so the caller can distinguish that race
   * from "invoice not found" and avoid double-issuing / burning a duplicate number.
   */
  issueInTx(data: IssueInvoiceData): Promise<Result<Invoice | null>>;
  setPdfStorageKey(id: number, key: string): Promise<Result<Invoice>>;
  setLicenseId(id: number, licenseId: number): Promise<Result<Invoice>>;
  /** Conditional on status='issued'; returns `Ok(null)` if already paid/void/not found. */
  markPaid(id: number, paidAt: Date, paymentRef: string): Promise<Result<Invoice | null>>;
  /** Conditional on status in ('draft','issued','paid'); returns `Ok(null)` if already void/not found. */
  markVoid(id: number, reason: string): Promise<Result<Invoice | null>>;
  /** Knjižno odobrenje sa sopstvenim brojem (deli sekvencu) — atomično. */
  createCreditNoteInTx(data: CreditNoteData, year: number): Promise<Result<InvoiceWithLines>>;
  /**
   * Issued, unpaid invoices whose due date is on or before `onOrBefore` — the candidate set for
   * dunning reminders. Bounded by `limit` so one cron run cannot fan out unboundedly.
   */
  findOverdueForDunning(onOrBefore: string, limit: number): Promise<Result<Invoice[]>>;
  /**
   * Advances the dunning stage, conditional on the row still being at `fromStage` and still
   * unpaid. Returns `Ok(false)` if it was not — two overlapping cron runs (or a payment landing
   * mid-send) then cannot produce a duplicate reminder.
   */
  advanceDunningStage(id: number, fromStage: number, sentAt: Date): Promise<Result<boolean>>;
}
