import type { Invoice, InvoiceStatus, InvoiceWithLines } from "../../models/Invoice";
import type { LicenseBoundType } from "../../models/License";

/** Stavka pri kreiranju nacrta — novac kao integer minor jedinice (para). */
export interface CreateInvoiceLineDto {
  description: string;
  quantity: number;
  unitPriceMinor: number;
  vatRateBps?: number;
}

export interface CreateInvoiceDraftDto {
  licenseId: number;
  buyerName?: string | null;
  buyerLegalName?: string | null;
  buyerAddress?: string | null;
  buyerCity?: string | null;
  buyerCountry?: string | null;
  buyerPib?: string | null;
  buyerVatId?: string | null;
  buyerRegistrationNo?: string | null;
  buyerEmail?: string | null;
  lines: CreateInvoiceLineDto[];
  dueDays?: number | null;
  supplyDate?: string | null;
  notes?: string | null;
}

export interface MarkInvoicePaidDto {
  paymentRef: string;
  paidAt?: string | null;
}

export interface VoidInvoiceDto {
  reason: string;
}

export interface InvoiceListQueryDto {
  status?: InvoiceStatus;
  licenseId?: number;
  boundType?: LicenseBoundType;
  boundId?: number;
  year?: number;
  search?: string;
}

export interface InvoiceActionResultDto {
  invoice: Invoice;
  message: string;
}

export type InvoiceDto = Invoice;
export type InvoiceWithLinesDto = InvoiceWithLines;
