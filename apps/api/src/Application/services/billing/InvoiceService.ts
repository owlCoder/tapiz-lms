import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import type { IInvoiceRepository, CreateInvoiceData } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { IFileStorageProvider, DownloadResult } from "../../../Domain/ports/IFileStorageProvider";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { Invoice, InvoiceWithLines, SellerSnapshot } from "../../../Domain/models/Invoice";
import type {
  CreateInvoiceDraftDto,
  InvoiceActionResultDto,
  InvoiceListQueryDto,
  MarkInvoicePaidDto,
  VoidInvoiceDto,
} from "../../../Domain/dto/billing/invoiceDtos";
import type { IssueLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  computeInvoiceTotals, computeLineSubtotalMinor, lineVatMinor, totalsAreConsistent, negateTotals,
} from "../../../shared/money";
import { InvoicePdfClient } from "./InvoicePdfClient";
import { InvoiceMailClient } from "./InvoiceMailClient";
import { BillingAuditLogger } from "./BillingAuditLogger";

const DEFAULT_VAT_BPS = 2000; // 20%
const DEFAULT_DUE_DAYS = 15;

function addDaysISO(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export class InvoiceService implements IInvoiceService {
  private readonly audit: BillingAuditLogger;

  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    private readonly licenseService: ILicenseService,
    private readonly storageService: IFileStorageProvider,
    private readonly pdfClient: InvoicePdfClient,
    private readonly mailClient: InvoiceMailClient,
    private readonly seller: SellerSnapshot,
    auditService?: IAuditService,
  ) {
    this.audit = new BillingAuditLogger(auditService);
  }

  /** Izvuci čitljivu poruku iz greške (StructuredError ili string). */
  private errText(error: unknown): string {
    if (typeof error === "string") return error;
    if (error && typeof error === "object" && "message" in error) return String((error as { message: unknown }).message);
    return "nepoznata greška";
  }

  listInvoices(query?: InvoiceListQueryDto): Promise<Result<Invoice[]>> {
    return this.invoiceRepo.list(query);
  }

  async getInvoice(id: number): Promise<Result<InvoiceWithLines>> {
    const found = await this.invoiceRepo.findByIdWithLines(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    return Ok(found.value);
  }

  async createDraft(input: CreateInvoiceDraftDto, actorId: number): Promise<Result<InvoiceActionResultDto>> {
    if (!input.lines.length) return ErrCode(MessageCode.INVOICE_NO_LINES);

    // Faktura bira instituciju + plan; licenca NE mora postojati — nastaje pri plaćanju.
    // (Ako je licenseId prosleđen, to je obnova postojeće licence.)
    const vatRateBps = DEFAULT_VAT_BPS;
    const computedLines = input.lines.map((l) => {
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

    const data: CreateInvoiceData = {
      licenseId: input.licenseId ?? null,
      boundType: input.boundType,
      boundId: input.boundId,
      plan: input.plan,
      durationDays: input.durationDays ?? null,
      buyerName: input.buyerName ?? null,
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

    const created = await this.invoiceRepo.createDraft(data);
    if (!created.ok) return created;
    await this.audit.log(actorId, "invoice_created", created.value);
    return Ok({ invoice: created.value, message: "Nacrt fakture je kreiran" });
  }

  async issueInvoice(id: number, actorId: number): Promise<Result<InvoiceActionResultDto>> {
    const found = await this.invoiceRepo.findByIdWithLines(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    const draft = found.value;

    if (draft.status !== "draft") return ErrCode(MessageCode.INVOICE_NOT_DRAFT);

    // Gate 1: obavezna poreska polja kupca.
    if (!draft.buyerName || !draft.buyerLegalName || !draft.buyerAddress || !draft.buyerPib) {
      return ErrCode(MessageCode.INVOICE_BUYER_TAX_FIELDS_REQUIRED);
    }
    // Gate 2: novac mora biti konzistentan.
    if (!totalsAreConsistent({ subtotalMinor: draft.subtotalMinor, vatMinor: draft.vatMinor, totalMinor: draft.totalMinor })) {
      return ErrCode(MessageCode.INVOICE_TOTALS_MISMATCH);
    }

    const now = new Date();
    const issueDate = now.toISOString().slice(0, 10);
    // Broj se dodeljuje atomično + flip na 'issued' (gap-free; rollback vraća i seq).
    const issued = await this.invoiceRepo.issueInTx({
      invoiceId: id,
      year: now.getFullYear(),
      issueDate,
      supplyDate: draft.supplyDate ?? issueDate,
      dueDate: draft.dueDate ?? addDaysISO(now, DEFAULT_DUE_DAYS),
      sellerSnapshot: this.seller,
    });
    if (!issued.ok) return issued;

    // PDF se generiše JEDNOM posle commit-a (eksterni HTTP ne može u tx).
    // Sve awaited pre odgovora (Vercel freeze). Greška u PDF-u ne poništava broj —
    // faktura ostaje 'issued', regeneratePdf je recovery.
    await this.renderStoreAndMail(issued.value);

    const final = await this.invoiceRepo.findById(id);
    await this.audit.log(actorId, "invoice_issued", issued.value, { number: issued.value.number });
    return Ok({ invoice: final.ok && final.value ? final.value : issued.value, message: `Faktura ${issued.value.number} je izdata` });
  }

  /** Render PDF → storage → upiši key → pošalji mejl. Sve awaited; greške se gutaju (recovery). */
  private async renderStoreAndMail(invoice: Invoice): Promise<void> {
    const withLines = await this.invoiceRepo.findByIdWithLines(invoice.id);
    if (!withLines.ok || !withLines.value) return;
    const seller = invoice.sellerSnapshot ?? this.seller;
    let pdfBytes: Uint8Array;
    try {
      pdfBytes = await this.pdfClient.renderInvoice(invoice, withLines.value.lines, seller);
    } catch {
      return; // ostaje bez pdf_storage_key; regeneratePdf popravlja
    }
    try {
      const fileName = `faktura-${invoice.number ?? invoice.id}.pdf`;
      const uploaded = await this.storageService.upload(fileName, "application/pdf", Buffer.from(pdfBytes), "invoices", false);
      await this.invoiceRepo.setPdfStorageKey(invoice.id, uploaded.fileId);
    } catch {
      return;
    }
    if (invoice.buyerEmail) {
      try {
        await this.mailClient.sendInvoice(invoice.buyerEmail, invoice, pdfBytes);
      } catch {
        // mejl je best-effort; faktura je izdata i sačuvana
      }
    }
  }

  async markPaid(id: number, input: MarkInvoicePaidDto, actorId: number): Promise<Result<InvoiceActionResultDto>> {
    const found = await this.invoiceRepo.findById(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    const invoice = found.value;

    if (invoice.status === "paid") return ErrCode(MessageCode.INVOICE_ALREADY_PAID);
    if (invoice.status !== "issued") return ErrCode(MessageCode.INVOICE_NOT_ISSUED);

    const paidAt = input.paidAt ? new Date(input.paidAt) : new Date();
    const updated = await this.invoiceRepo.markPaid(id, paidAt, input.paymentRef);
    if (!updated.ok) return updated;

    // Integracija sa license lifecycle: plaćena faktura KREIRA (ako ne postoji) i
    // aktivira licencu vezanu za instituciju. Nema viseće licence pre uplate.
    let message = "Faktura je označena kao plaćena";
    if (invoice.boundType && invoice.boundId && invoice.plan) {
      // 1) licenca: postojeća (obnova) ili nova izdata na osnovu fakture
      let licenseKey: string | null = null;
      if (invoice.licenseId) {
        const existing = await this.licenseService.getLicense(invoice.licenseId);
        if (existing.ok) licenseKey = existing.value.key;
      }
      if (!licenseKey) {
        const issued = await this.licenseService.issueLicense(
          {
            plan: invoice.plan as IssueLicenseDto["plan"],
            durationDays: invoice.durationDays ?? null,
            issuedToEmail: invoice.buyerEmail,
            discountNote: `Faktura ${invoice.number}`,
          },
          actorId,
        );
        if (issued.ok) {
          licenseKey = issued.value.license.key;
          await this.invoiceRepo.setLicenseId(id, issued.value.license.id);
        } else {
          message = `Faktura plaćena; izdavanje licence nije uspelo: ${this.errText(issued.error)}`;
        }
      }
      // 2) aktivacija (vezivanje za instituciju)
      if (licenseKey) {
        const activated = await this.licenseService.activateLicense(
          { key: licenseKey, boundType: invoice.boundType, boundId: invoice.boundId },
          actorId,
        );
        message = activated.ok
          ? `Faktura plaćena; licenca ${licenseKey} je aktivirana za instituciju`
          : `Faktura plaćena; aktivacija licence nije uspela: ${this.errText(activated.error)}`;
      }
    }

    await this.audit.log(actorId, "invoice_paid", updated.value, { paymentRef: input.paymentRef });
    const refreshed = await this.invoiceRepo.findById(id);
    return Ok({ invoice: refreshed.ok && refreshed.value ? refreshed.value : updated.value, message });
  }

  async voidInvoice(id: number, input: VoidInvoiceDto, actorId: number): Promise<Result<InvoiceActionResultDto>> {
    const found = await this.invoiceRepo.findByIdWithLines(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    const original = found.value;

    if (original.status === "draft") {
      // Nacrt se samo gasi (nema broj, nema dokument).
      const voided = await this.invoiceRepo.markVoid(id, input.reason);
      if (!voided.ok) return voided;
      await this.audit.log(actorId, "invoice_voided", voided.value, { reason: input.reason });
      return Ok({ invoice: voided.value, message: "Nacrt je poništen" });
    }

    // Izdata/plaćena faktura je NEPROMENLJIVA → knjižno odobrenje (negirani iznosi).
    const now = new Date();
    const creditData = {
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
      notes: `Knjižno odobrenje za fakturu ${original.number}. Razlog: ${input.reason}`,
      issuedBy: actorId,
      creditNoteOfId: original.id,
      sellerSnapshot: original.sellerSnapshot ?? this.seller,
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
    const creditNote = await this.invoiceRepo.createCreditNoteInTx(creditData, now.getFullYear());
    if (!creditNote.ok) return creditNote;

    const voided = await this.invoiceRepo.markVoid(id, input.reason);
    if (!voided.ok) return voided;

    await this.renderStoreAndMail(creditNote.value);
    await this.audit.log(actorId, "invoice_voided", voided.value, { reason: input.reason, creditNoteId: creditNote.value.id });
    return Ok({ invoice: voided.value, message: `Izdato knjižno odobrenje ${creditNote.value.number}` });
  }

  async getPdfForDownload(id: number): Promise<Result<DownloadResult>> {
    const found = await this.invoiceRepo.findById(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    if (!found.value.pdfStorageKey) return ErrCode(MessageCode.INVOICE_PDF_NOT_AVAILABLE);
    try {
      const dl = await this.storageService.download(found.value.pdfStorageKey);
      return Ok(dl);
    } catch {
      return ErrCode(MessageCode.INVOICE_PDF_NOT_AVAILABLE);
    }
  }

  async regeneratePdf(id: number): Promise<Result<Invoice>> {
    const found = await this.invoiceRepo.findById(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    if (found.value.status === "draft") return ErrCode(MessageCode.INVOICE_NOT_DRAFT);
    await this.renderStoreAndMail(found.value);
    const refreshed = await this.invoiceRepo.findById(id);
    return refreshed.ok && refreshed.value ? Ok(refreshed.value) : Ok(found.value);
  }
}
