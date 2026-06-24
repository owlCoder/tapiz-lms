import apiClient from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type {
  CreateInvoiceDraftPayload, InvoiceActionResult, InvoiceDto, InvoiceListParams,
  InvoiceWithLinesDto, MarkInvoicePaidPayload, UpdateInvoiceDraftPayload, VoidInvoicePayload,
} from "../../contracts/billing/models/invoiceModels";

export const billingService = {
  list: (params?: InvoiceListParams) =>
    apiClient.get<InvoiceDto[]>("/admin/billing", { params }).then((r) => r.data),
  get: (id: number) =>
    apiClient.get<InvoiceWithLinesDto>(`/admin/billing/${id}`).then((r) => r.data),
  createDraft: (payload: CreateInvoiceDraftPayload) =>
    apiClient.post<InvoiceActionResult>("/admin/billing", payload).then((r) => r.data),
  updateDraft: (id: number, payload: UpdateInvoiceDraftPayload) =>
    apiClient.put<InvoiceActionResult>(`/admin/billing/${id}`, payload).then((r) => r.data),
  issue: (id: number) =>
    apiClient.post<InvoiceActionResult>(`/admin/billing/${id}/issue`, {}).then((r) => r.data),
  markPaid: (id: number, payload: MarkInvoicePaidPayload) =>
    apiClient.post<InvoiceActionResult>(`/admin/billing/${id}/mark-paid`, payload).then((r) => r.data),
  void: (id: number, payload: VoidInvoicePayload) =>
    apiClient.post<InvoiceActionResult>(`/admin/billing/${id}/void`, payload).then((r) => r.data),
  regeneratePdf: (id: number) =>
    apiClient.post<InvoiceDto>(`/admin/billing/${id}/regenerate-pdf`, {}).then((r) => r.data),

  /** Download sačuvanog PDF-a kroz rest-api (auth-protected). */
  async downloadPdf(id: number, number?: string | null): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/admin/billing/${id}/pdf`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `faktura-${number ?? id}.pdf`);
  },
};
