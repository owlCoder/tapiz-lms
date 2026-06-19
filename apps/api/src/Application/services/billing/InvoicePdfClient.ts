import type { Invoice, InvoiceLine, SellerSnapshot } from "../../../Domain/models/Invoice";

export interface InvoicePdfClientConfig {
  baseUrl: string;
  secret: string;
}

/** Tip dokumenta: predračun (avans), konačan račun, knjižno odobrenje. */
export type InvoiceDocType = "avans" | "final" | "credit";

export interface RenderInvoiceOptions {
  docType: InvoiceDocType;
  /** IPS QR kao base64 PNG data URL — samo na konačnom računu. */
  qrImage?: string | null;
}

/** Server-to-server klijent ka tapiz-services/pdf — renderuje fakturu u PDF bajtove. */
export class InvoicePdfClient {
  constructor(private readonly config: InvoicePdfClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  /** Vraća PDF bajtove; baca na grešku (servis ih mapira u INVOICE_PDF_RENDER_FAILED). */
  async renderInvoice(invoice: Invoice, lines: InvoiceLine[], seller: SellerSnapshot, options: RenderInvoiceOptions): Promise<Uint8Array> {
    if (!this.isEnabled()) throw new Error("PDF service not configured");
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/pdf/invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          docType: options.docType,
          qrImage: options.qrImage ?? null,
          seller,
          number: invoice.number,
          issueDate: invoice.issueDate,
          supplyDate: invoice.supplyDate,
          dueDate: invoice.dueDate,
          currency: invoice.currency,
          buyer: {
            name: invoice.buyerName,
            legalName: invoice.buyerLegalName,
            address: invoice.buyerAddress,
            city: invoice.buyerCity,
            country: invoice.buyerCountry,
            pib: invoice.buyerPib,
            vatId: invoice.buyerVatId,
            registrationNo: invoice.buyerRegistrationNo,
            email: invoice.buyerEmail,
          },
          lines: lines.map((l) => ({
            description: l.description,
            quantity: l.quantity,
            unitPriceMinor: l.unitPriceMinor,
            lineSubtotalMinor: l.lineSubtotalMinor,
            vatRateBps: l.vatRateBps,
            lineVatMinor: l.lineVatMinor,
            lineTotalMinor: l.lineTotalMinor,
          })),
          totals: {
            subtotalMinor: invoice.subtotalMinor,
            vatRateBps: invoice.vatRateBps,
            vatMinor: invoice.vatMinor,
            totalMinor: invoice.totalMinor,
          },
          notes: invoice.notes,
          isCreditNote: invoice.creditNoteOfId !== null,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        throw new Error(`PDF service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
      return new Uint8Array(await res.arrayBuffer());
    } finally {
      clearTimeout(timeout);
    }
  }
}
