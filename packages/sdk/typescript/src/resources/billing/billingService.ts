import apiClient from "../../client/apiClient";
import { billingApi } from "../../client/generatedApi";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type {
  BillingCostSummaryDto, BillingUsageForecastDto, BillingUsageSnapshotDto, CreateInvoiceDraftPayload, InvoiceActionResult, InvoiceDto,
  InvoiceListParams, InvoiceWithLinesDto, MarkInvoicePaidPayload, UniversityUsageOverviewDto, UpdateInvoiceDraftPayload,
  VoidInvoicePayload,
} from "../../contracts/billing/models/invoiceModels";

/**
 * Delegates to the generated `BillingApi` client (RouteContract migration, Phase 16 + the
 * `billingAnalytics` addition), unwrapping `.data` since these historically returned the bare
 * payload, not the raw AxiosResponse. Public method names/signatures are unchanged so existing
 * `apps/web` consumers need no changes. `billingPdf` stays on a raw `apiClient` blob request —
 * it's `typescript`-only in `clientTargets` and the generated client's `File` return type isn't
 * a better fit than the existing blob-download flow.
 */
export const billingService = {
  list: (params?: InvoiceListParams) =>
    billingApi.billingList(params?.status, params?.licenseId, params?.boundType, params?.boundId, params?.year, params?.search)
      .then((r) => r.data as InvoiceDto[]),
  get: (id: number) =>
    billingApi.billingGet(id).then((r) => r.data as InvoiceWithLinesDto),
  createDraft: (payload: CreateInvoiceDraftPayload) =>
    billingApi.billingCreateDraft(payload as Parameters<typeof billingApi.billingCreateDraft>[0]).then((r) => r.data as unknown as InvoiceActionResult),
  updateDraft: (id: number, payload: UpdateInvoiceDraftPayload) =>
    billingApi.billingUpdateDraft(id, payload as Parameters<typeof billingApi.billingUpdateDraft>[1]).then((r) => r.data as unknown as InvoiceActionResult),
  issue: (id: number) =>
    billingApi.billingIssue(id).then((r) => r.data as unknown as InvoiceActionResult),
  markPaid: (id: number, payload: MarkInvoicePaidPayload) =>
    billingApi.billingMarkPaid(id, payload).then((r) => r.data as unknown as InvoiceActionResult),
  void: (id: number, payload: VoidInvoicePayload) =>
    billingApi.billingVoid(id, payload).then((r) => r.data as unknown as InvoiceActionResult),
  regeneratePdf: (id: number) =>
    billingApi.billingRegeneratePdf(id).then((r) => r.data as unknown as InvoiceDto),
  getUsage: (boundType: "faculty" | "university", boundId: number) =>
    billingApi.billingUsage(boundType, boundId).then((r) => r.data as unknown as BillingUsageSnapshotDto),
  getUsageForecast: (boundType: "faculty" | "university", boundId: number) =>
    billingApi.billingUsageForecast(boundType, boundId).then((r) => r.data as unknown as BillingUsageForecastDto),
  getUsageOverview: () =>
    billingApi.billingUsageOverview().then((r) => r.data as unknown as UniversityUsageOverviewDto[]),
  getCostSummary: () =>
    billingApi.billingCostSummary().then((r) => r.data as unknown as BillingCostSummaryDto),

  /** Download sačuvanog PDF-a kroz rest-api (auth-protected). */
  async downloadPdf(id: number, number?: string | null): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/admin/billing/${id}/pdf`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `faktura-${number ?? id}.pdf`);
  },
};
