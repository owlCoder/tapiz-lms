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

export interface IInvoiceRepository {
  list(query?: InvoiceListQueryDto): Promise<Result<Invoice[]>>;
  /** Raw grouped aggregates for the `billingAnalytics` route — `fromMonth` is inclusive, `"YYYY-MM-01"`. */
  getRevenueAnalytics(fromMonth: string, recentLimit: number): Promise<Result<RevenueAnalyticsRaw>>;
  findById(id: number): Promise<Result<Invoice | null>>;
  findByIdWithLines(id: number): Promise<Result<InvoiceWithLines | null>>;
  createDraft(data: CreateInvoiceData): Promise<Result<InvoiceWithLines>>;
  /** Izmena nacrta: update polja + zameni stavke (atomično). Samo za status 'draft'. */
  updateDraft(id: number, data: CreateInvoiceData): Promise<Result<InvoiceWithLines>>;
  /** Atomično: dodeli sledeći broj za godinu + flip na 'issued' + datumi + seller. */
  issueInTx(data: IssueInvoiceData): Promise<Result<Invoice>>;
  setPdfStorageKey(id: number, key: string): Promise<Result<Invoice>>;
  setLicenseId(id: number, licenseId: number): Promise<Result<Invoice>>;
  markPaid(id: number, paidAt: Date, paymentRef: string): Promise<Result<Invoice>>;
  markVoid(id: number, reason: string): Promise<Result<Invoice>>;
  /** Knjižno odobrenje sa sopstvenim brojem (deli sekvencu) — atomično. */
  createCreditNoteInTx(data: CreditNoteData, year: number): Promise<Result<InvoiceWithLines>>;
}
