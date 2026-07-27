import type { CreateInvoiceLinePayload } from "../../../features/billing";
import { formatDateLong } from "../../../utils/date";

export interface Institution {
  id: number;
  name: string;
  shortName: string;
  city?: string | null;
  contactEmail?: string | null;
}

export interface DraftForm {
  boundType: "faculty" | "university";
  universityId: number | null;
  boundId: number | null;
  plan: "starter" | "pro" | "institution";
  durationDays: number;
  buyerLegalName: string;
  buyerAddress: string;
  buyerCity: string;
  buyerPib: string;
  buyerVatId: string;
  buyerEmail: string;
  lines: CreateInvoiceLinePayload[];
}

export const emptyLine = (): CreateInvoiceLinePayload => ({ description: "", quantity: 1, unitPriceMinor: 0 });

export const emptyDraft = (): DraftForm => ({
  boundType: "faculty", universityId: null, boundId: null, plan: "institution", durationDays: 365,
  buyerLegalName: "", buyerAddress: "", buyerCity: "", buyerPib: "", buyerVatId: "", buyerEmail: "",
  lines: [emptyLine()],
});

/** Izvuci poruku greške iz axios/SDK error objekta. */
export function extractError(e: unknown): string | null {
  if (e && typeof e === "object") {
    const resp = (e as { response?: { data?: { error?: string; message?: string } } }).response;
    return resp?.data?.error ?? resp?.data?.message ?? (e as { message?: string }).message ?? null;
  }
  return null;
}

export function formatDate(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : formatDateLong(value);
}
