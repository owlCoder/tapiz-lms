import { BRAND } from "../../../shared/brand";
import type { Invoice } from "../../../Domain/models/Invoice";

export interface InvoiceMailClientConfig {
  baseUrl: string;
  secret: string;
}

/** Šalje izdatu fakturu kupcu sa PDF prilogom (tapiz-services/mail). */
export class InvoiceMailClient {
  constructor(private readonly config: InvoiceMailClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async sendInvoice(to: string, invoice: Invoice, pdfBytes: Uint8Array): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 20_000);
    try {
      // PDF kao base64 prilog (mail servis ga dekodira i kači).
      const pdfBase64 = Buffer.from(pdfBytes).toString("base64");
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          to,
          number: invoice.number,
          buyerName: invoice.buyerLegalName ?? invoice.buyerName,
          totalMinor: invoice.totalMinor,
          currency: invoice.currency,
          dueDate: invoice.dueDate,
          isCreditNote: invoice.creditNoteOfId !== null,
          pdfBase64,
          appName: BRAND.product,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Opomena za neplaćenu fakturu. Bez PDF priloga — kupac je original već dobio pri izdavanju,
   * pa je opomena kratka poruka, a ne ponovno slanje dokumenta.
   */
  async sendReminder(
    to: string,
    invoice: Invoice,
    daysOverdue: number,
    stage: number,
  ): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 20_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-invoice-reminder`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          to,
          number: invoice.number,
          buyerName: invoice.buyerLegalName ?? invoice.buyerName,
          totalMinor: invoice.totalMinor,
          currency: invoice.currency,
          dueDate: invoice.dueDate,
          daysOverdue,
          stage,
          appName: BRAND.product,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
    } finally {
      clearTimeout(timeout);
    }
  }
}
