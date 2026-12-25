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
  // Institucija + plan koje faktura naplaćuje; licenca nastaje pri plaćanju.
  boundType: LicenseBoundType;
  boundId: number;
  plan: string;
  durationDays?: number | null;
  // Opciono — popunjeno samo za obnovu već postojeće licence.
  licenseId?: number | null;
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
  prefillFromUsage?: boolean;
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
  /**
   * Stanje vezane licence posle akcije (relevantno za markPaid):
   * - "applied": licenca izdata/aktivirana za instituciju,
   * - "skipped": faktura nema boundType/boundId/plan → ništa nije aktivirano,
   * - "failed": pokušaj izdavanja/aktivacije pao (faktura ostaje plaćena),
   * - null: akcija ne dira licencu (createDraft, issue, void…).
   * UI koristi ovo da NE prikaže lažno "uspešno" kad licenca nije primenjena.
   */
  licenseResult?: "applied" | "skipped" | "failed" | null;
}

export type InvoiceDto = Invoice;
export type InvoiceWithLinesDto = InvoiceWithLines;
