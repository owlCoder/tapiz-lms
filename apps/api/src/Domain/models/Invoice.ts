import type { LicenseBoundType } from "./License";

export const INVOICE_STATUSES = ["draft", "issued", "paid", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

/** Podaci prodavca — snapshot iz env/config-a pri izdavanju (nepromenljivo). */
export interface SellerSnapshot {
  name: string;
  legalName: string;
  address: string;
  city: string;
  country: string;
  pib: string;
  vatId: string | null;
  registrationNo: string | null;
  email: string | null;
  bankAccount: string;        // žiro račun
  paymentModel: string | null; // model poziva na broj (npr. "97")
}

export interface InvoiceLine {
  id: number;
  invoiceId: number;
  description: string;
  quantity: number;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  vatRateBps: number;
  lineVatMinor: number;
  lineTotalMinor: number;
  sortOrder: number;
}

export interface Invoice {
  id: number;
  number: string | null;
  status: InvoiceStatus;
  licenseId: number | null;
  boundType: LicenseBoundType | null;
  boundId: number | null;
  plan: string | null;
  durationDays: number | null;

  buyerName: string | null;
  buyerLegalName: string | null;
  buyerAddress: string | null;
  buyerCity: string | null;
  buyerCountry: string | null;
  buyerPib: string | null;
  buyerVatId: string | null;
  buyerRegistrationNo: string | null;
  buyerEmail: string | null;

  sellerSnapshot: SellerSnapshot | null;

  currency: string;
  subtotalMinor: number;
  vatRateBps: number;
  vatMinor: number;
  totalMinor: number;

  issueDate: string | null;
  supplyDate: string | null;
  dueDate: string | null;

  pdfStorageKey: string | null;
  paidAt: Date | null;
  paymentRef: string | null;

  voidReason: string | null;
  voidedAt: Date | null;
  creditNoteOfId: number | null;

  /** Number of the last dunning reminder sent (0 = none). See `InvoiceDunningService`. */
  dunningStage: number;
  dunningLastSentAt: Date | null;

  notes: string | null;
  issuedBy: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceWithLines extends Invoice {
  lines: InvoiceLine[];
}
