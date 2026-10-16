import type { IInvoiceRepository } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { Invoice, SellerSnapshot } from "../../../Domain/models/Invoice";
import QRCode from "qrcode";
import { buildIpsQrString } from "../../../shared/ipsQr";
import type { InvoicePdfClient, InvoiceDocType } from "./InvoicePdfClient";
import type { InvoiceMailClient } from "./InvoiceMailClient";

/**
 * PDF dokument fakture: render iz nepromenljivog snapshot-a i (best-effort) slanje mejlom.
 * PDF se NE čuva u storage — deterministički je, pa se generiše on-demand.
 */
export class InvoiceDocumentRenderer {
  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    private readonly pdfClient: InvoicePdfClient,
    private readonly mailClient: InvoiceMailClient,
    private readonly seller: SellerSnapshot,
  ) {}

  /** Tip dokumenta po stanju: storno → knjižno odobrenje; plaćeno → konačan račun; inače avans. */
  private docType(invoice: Invoice): InvoiceDocType {
    if (invoice.creditNoteOfId !== null) return "credit";
    return invoice.status === "paid" ? "final" : "avans";
  }

  /** Render PDF bajtove iz nepromenljivog snapshot-a fakture (ili null ako render padne). */
  async renderPdfBytes(invoice: Invoice): Promise<Uint8Array | null> {
    const withLines = await this.invoiceRepo.findByIdWithLines(invoice.id);
    if (!withLines.ok || !withLines.value) return null;
    const seller = invoice.sellerSnapshot ?? this.seller;
    const docType = this.docType(invoice);
    // IPS QR za plaćanje stoji SAMO na konačnom računu (plaćena faktura).
    let qrImage: string | null = null;
    if (docType === "final") {
      try {
        qrImage = await QRCode.toDataURL(buildIpsQrString(invoice, seller), { width: 240, margin: 1 });
      } catch {
        qrImage = null; // QR je best-effort; račun se i bez njega renderuje
      }
    }
    try {
      return await this.pdfClient.renderInvoice(invoice, withLines.value.lines, seller, { docType, qrImage });
    } catch {
      return null;
    }
  }

  /** Render PDF → pošalji mejl kupcu (best-effort). PDF se NE čuva u storage. */
  async renderAndMail(invoice: Invoice): Promise<void> {
    if (!invoice.buyerEmail) return;
    const pdfBytes = await this.renderPdfBytes(invoice);
    if (!pdfBytes) return;
    try {
      await this.mailClient.sendInvoice(invoice.buyerEmail, invoice, pdfBytes);
    } catch {
      // mejl je best-effort; faktura je izdata bez obzira na ishod mejla
    }
  }
}
