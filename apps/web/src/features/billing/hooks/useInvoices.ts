import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";
import type {
  CreateInvoiceDraftPayload, InvoiceListParams, MarkInvoicePaidPayload,
  UpdateInvoiceDraftPayload, VoidInvoicePayload,
} from "@tapizlabs/sdk/contracts";

export function useInvoices(params?: InvoiceListParams) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "invoices", params], queryFn: () => billingService.list(params) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "invoices"] });
  return {
    ...query,
    createDraft: useMutation({ mutationFn: (p: CreateInvoiceDraftPayload) => billingService.createDraft(p), onSuccess: invalidate }),
    updateDraft: useMutation({ mutationFn: ({ id, payload }: { id: number; payload: UpdateInvoiceDraftPayload }) => billingService.updateDraft(id, payload), onSuccess: invalidate }),
    get: (id: number) => billingService.get(id),
    issue: useMutation({ mutationFn: (id: number) => billingService.issue(id), onSuccess: invalidate }),
    markPaid: useMutation({ mutationFn: ({ id, payload }: { id: number; payload: MarkInvoicePaidPayload }) => billingService.markPaid(id, payload), onSuccess: invalidate }),
    voidInvoice: useMutation({ mutationFn: ({ id, payload }: { id: number; payload: VoidInvoicePayload }) => billingService.void(id, payload), onSuccess: invalidate }),
    downloadPdf: (id: number, number?: string | null) => billingService.downloadPdf(id, number),
  };
}
