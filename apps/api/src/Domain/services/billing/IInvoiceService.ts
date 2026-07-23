import type { Result } from "../../../shared/result";
import type { Invoice, InvoiceWithLines } from "../../models/Invoice";
import type {
  CreateInvoiceDraftDto,
  InvoiceActionResultDto,
  InvoiceListQueryDto,
  MarkInvoicePaidDto,
  VoidInvoiceDto,
} from "../../dto/billing/invoiceDtos";
import type { DownloadResult } from "../../ports/IFileStorageProvider";
import type { BillingAnalyticsDto } from "../../dto/billing/billingAnalyticsDtos";
import type { BillingUsageSnapshotDto, UniversityUsageOverviewDto } from "../../dto/billing/billingUsageDtos";
import type { BillingUsageForecastDto } from "../../dto/billing/billingForecastDtos";
import type { BillingCostSummaryDto } from "../../dto/billing/billingCostSummaryDto";
import type { LicenseBoundType } from "../../models/License";

export interface IInvoiceService {
  listInvoices(query?: InvoiceListQueryDto): Promise<Result<Invoice[]>>;
  getBillingAnalytics(months: number): Promise<Result<BillingAnalyticsDto>>;
  getUsageSnapshot(boundType: LicenseBoundType, boundId: number): Promise<Result<BillingUsageSnapshotDto>>;
  getUsageForecast(boundType: LicenseBoundType, boundId: number): Promise<Result<BillingUsageForecastDto>>;
  /** Faculty-manager cost dashboard: plan price + storage usage + license seats, one faculty at a time. */
  getCostSummary(facultyId: number): Promise<Result<BillingCostSummaryDto>>;
  /** All universities with their faculties nested, each carrying its own usage snapshot — drives the super-admin expand/collapse usage cards. */
  getUsageOverview(): Promise<Result<UniversityUsageOverviewDto[]>>;
  /** Captures the current usage snapshot for every faculty/university with an active license, for forecast history. Cron-only. */
  captureUsageSnapshots(): Promise<Result<number>>;
  getInvoice(id: number): Promise<Result<InvoiceWithLines>>;
  createDraft(input: CreateInvoiceDraftDto, actorId: number): Promise<Result<InvoiceActionResultDto>>;
  updateDraft(id: number, input: CreateInvoiceDraftDto, actorId: number): Promise<Result<InvoiceActionResultDto>>;
  issueInvoice(id: number, actorId: number): Promise<Result<InvoiceActionResultDto>>;
  markPaid(id: number, input: MarkInvoicePaidDto, actorId: number): Promise<Result<InvoiceActionResultDto>>;
  voidInvoice(id: number, input: VoidInvoiceDto, actorId: number): Promise<Result<InvoiceActionResultDto>>;
  getPdfForDownload(id: number): Promise<Result<DownloadResult>>;
  /** Recovery: re-render PDF iz snapshot-a već izdate fakture (broj/iznosi se ne menjaju). */
  regeneratePdf(id: number): Promise<Result<Invoice>>;
}
