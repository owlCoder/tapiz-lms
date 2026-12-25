import type { CreateInvoiceData, CreditNoteData } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { InvoiceWithLines, SellerSnapshot } from "../../../Domain/models/Invoice";
import type { CreateInvoiceDraftDto } from "../../../Domain/dto/billing/invoiceDtos";
import type { BillingUsageSnapshotDto } from "../../../Domain/dto/billing/billingUsageDtos";
import { computeInvoiceTotals, computeLineSubtotalMinor, lineVatMinor, negateTotals } from "../../../shared/money";

export const DEFAULT_VAT_BPS = 2000; // 20%
export const DEFAULT_DUE_DAYS = 15;

export function addDaysISO(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Usage-derived line items for `prefillFromUsage` — unit prices are left at 0 for the admin to fill in before issuing. */
export function usageLinesFromSnapshot(snapshot: BillingUsageSnapshotDto): CreateInvoiceDraftDto["lines"] {
  const storageGb = Math.round((snapshot.storageBytesUsed / 1e9) * 100) / 100;
  return [
    { description: "Storage usage (GB)", quantity: Math.max(1, Math.ceil(storageGb)), unitPriceMinor: 0 },
    { description: "Active students", quantity: Math.max(1, snapshot.activeStudentCount), unitPriceMinor: 0 },
  ];
}

/** Mapiraj DTO nacrta u repo podatke + izračunaj sve iznose (deljeno create/update). */
export function computeDraftData(
  input: CreateInvoiceDraftDto,
  lines: CreateInvoiceDraftDto["lines"],
  actorId: number,
): CreateInvoiceData {
  const vatRateBps = DEFAULT_VAT_BPS;
  const computedLines = lines.map((l) => {
    const lineSubtotalMinor = computeLineSubtotalMinor({ quantity: l.quantity, unitPriceMinor: l.unitPriceMinor });
    const lvat = lineVatMinor(lineSubtotalMinor, l.vatRateBps ?? vatRateBps);
    return {
      ...l,
      vatRateBps: l.vatRateBps ?? vatRateBps,
      lineSubtotalMinor,
      lineVatMinor: lvat,
      lineTotalMinor: lineSubtotalMinor + lvat,
    };
  });
  const totals = computeInvoiceTotals(computedLines.map((l) => l.lineSubtotalMinor), vatRateBps);

  return {
    licenseId: input.licenseId ?? null,
    boundType: input.boundType,
    boundId: input.boundId,
    plan: input.plan,
    durationDays: input.durationDays ?? null,
    // buyerName je kratak/prikazni naziv; UI prikuplja samo pun pravni naziv,
    // pa padamo na buyerLegalName da zadovoljimo poreski gate pri izdavanju.
    buyerName: input.buyerName ?? input.buyerLegalName ?? null,
    buyerLegalName: input.buyerLegalName ?? null,
    buyerAddress: input.buyerAddress ?? null,
    buyerCity: input.buyerCity ?? null,
    buyerCountry: input.buyerCountry ?? "Serbia",
    buyerPib: input.buyerPib ?? null,
    buyerVatId: input.buyerVatId ?? null,
    buyerRegistrationNo: input.buyerRegistrationNo ?? null,
    buyerEmail: input.buyerEmail ?? null,
    currency: "RSD",
    vatRateBps,
    subtotalMinor: totals.subtotalMinor,
    vatMinor: totals.vatMinor,
    totalMinor: totals.totalMinor,
    notes: input.notes ?? null,
    issuedBy: actorId,
    lines: computedLines,
  };
}

/** Izdata/plaćena faktura je NEPROMENLJIVA → knjižno odobrenje (negirani iznosi). */
export function buildCreditNoteData(
  original: InvoiceWithLines,
  reason: string,
  actorId: number,
  fallbackSeller: SellerSnapshot,
): CreditNoteData {
  return {
    licenseId: original.licenseId,
    boundType: original.boundType,
    boundId: original.boundId,
    buyerName: original.buyerName,
    buyerLegalName: original.buyerLegalName,
    buyerAddress: original.buyerAddress,
    buyerCity: original.buyerCity,
    buyerCountry: original.buyerCountry,
    buyerPib: original.buyerPib,
    buyerVatId: original.buyerVatId,
    buyerRegistrationNo: original.buyerRegistrationNo,
    buyerEmail: original.buyerEmail,
    currency: original.currency,
    vatRateBps: original.vatRateBps,
    ...negateTotals({ subtotalMinor: original.subtotalMinor, vatMinor: original.vatMinor, totalMinor: original.totalMinor }),
    notes: `Knjižno odobrenje za fakturu ${original.number}. Razlog: ${reason}`,
    issuedBy: actorId,
    creditNoteOfId: original.id,
    sellerSnapshot: original.sellerSnapshot ?? fallbackSeller,
    lines: original.lines.map((l) => ({
      description: l.description,
      quantity: l.quantity,
      unitPriceMinor: -l.unitPriceMinor,
      vatRateBps: l.vatRateBps,
      lineSubtotalMinor: -l.lineSubtotalMinor,
      lineVatMinor: -l.lineVatMinor,
      lineTotalMinor: -l.lineTotalMinor,
    })),
  };
}
