import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import type { IInvoiceRepository, CreateInvoiceData } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IPlanDefinitionRepository } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { HttpStorageUsageClient } from "../../../Infrastructure/storage/HttpStorageUsageClient";
import type { DownloadResult } from "../../../Domain/ports/IFileStorageProvider";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { Invoice, InvoiceWithLines, SellerSnapshot } from "../../../Domain/models/Invoice";
import type { LicenseBoundType } from "../../../Domain/models/License";
import type {
  CreateInvoiceDraftDto,
  InvoiceActionResultDto,
  InvoiceListQueryDto,
  MarkInvoicePaidDto,
  VoidInvoiceDto,
} from "../../../Domain/dto/billing/invoiceDtos";
import type { IssueLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import type { BillingAnalyticsDto } from "../../../Domain/dto/billing/billingAnalyticsDtos";
import type { BillingUsageSnapshotDto, UniversityUsageOverviewDto } from "../../../Domain/dto/billing/billingUsageDtos";
import type { BillingUsageForecastDto } from "../../../Domain/dto/billing/billingForecastDtos";
import type { BillingCostSummaryDto } from "../../../Domain/dto/billing/billingCostSummaryDto";
import type { IUsageSnapshotRepository } from "../../../Domain/repositories/billing/IUsageSnapshotRepository";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  computeInvoiceTotals, computeLineSubtotalMinor, lineVatMinor, totalsAreConsistent, negateTotals,
} from "../../../shared/money";
import QRCode from "qrcode";
import { buildIpsQrString } from "../../../shared/ipsQr";
import { InvoicePdfClient, type InvoiceDocType } from "./InvoicePdfClient";
import { InvoiceMailClient } from "./InvoiceMailClient";
import { BillingAuditLogger } from "./BillingAuditLogger";
import { BillingUsageService } from "./BillingUsageService";

const DEFAULT_VAT_BPS = 2000; // 20%
const DEFAULT_DUE_DAYS = 15;

function addDaysISO(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export class InvoiceService implements IInvoiceService {
  private readonly audit: BillingAuditLogger;
  private readonly usage: BillingUsageService;

  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    private readonly licenseService: ILicenseService,
    private readonly pdfClient: InvoicePdfClient,
    private readonly mailClient: InvoiceMailClient,
    private readonly seller: SellerSnapshot,
    auditService: IAuditService | undefined,
    licenseRepo: ILicenseRepository,
    planDefinitionRepo: IPlanDefinitionRepository,
    facultyRepo: IFacultyRepository,
    universityRepo: IUniversityRepository,
    studentRepo: IStudentBaseRepository,
    storageUsageClient: HttpStorageUsageClient,
    usageSnapshotRepo: IUsageSnapshotRepository,
  ) {
    this.audit = new BillingAuditLogger(auditService);
    this.usage = new BillingUsageService(
      invoiceRepo,
      licenseRepo,
      planDefinitionRepo,
      facultyRepo,
      universityRepo,
      studentRepo,
      storageUsageClient,
      usageSnapshotRepo,
    );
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

  /** Usage-derived line items for `prefillFromUsage` — unit prices are left at 0 for the admin to fill in before issuing. */
  private async usageLines(boundType: CreateInvoiceDraftDto["boundType"], boundId: number): Promise<Result<CreateInvoiceDraftDto["lines"]>> {
    const snapshot = await this.getUsageSnapshot(boundType, boundId);
    if (!snapshot.ok) return snapshot as unknown as Result<CreateInvoiceDraftDto["lines"]>;
    const storageGb = Math.round((snapshot.value.storageBytesUsed / 1e9) * 100) / 100;
    return Ok([
      { description: "Storage usage (GB)", quantity: Math.max(1, Math.ceil(storageGb)), unitPriceMinor: 0 },
      { description: "Active students", quantity: Math.max(1, snapshot.value.activeStudentCount), unitPriceMinor: 0 },
    ]);
  }

  /** Mapiraj DTO nacrta u repo podatke + izračunaj sve iznose (deljeno create/update). */
  private async buildDraftData(input: CreateInvoiceDraftDto, actorId: number): Promise<Result<CreateInvoiceData>> {
    const vatRateBps = DEFAULT_VAT_BPS;
    let lines = input.lines;
    if (input.prefillFromUsage) {
      // Manual lines + prefillFromUsage together is caller confusion, not a silent override —
      // surface it instead of discarding whatever the caller sent.
      if (input.lines.length) return ErrCode(MessageCode.INVOICE_PREFILL_WITH_MANUAL_LINES);
      const prefilled = await this.usageLines(input.boundType, input.boundId);
      if (!prefilled.ok) return prefilled as unknown as Result<CreateInvoiceData>;
      lines = prefilled.value;
    }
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

    return Ok({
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
    });
  }

  async createDraft(input: CreateInvoiceDraftDto, actorId: number): Promise<Result<InvoiceActionResultDto>> {
    if (!input.prefillFromUsage && !input.lines.length) return ErrCode(MessageCode.INVOICE_NO_LINES);

    // Faktura bira instituciju + plan; licenca NE mora postojati — nastaje pri plaćanju.
    // (Ako je licenseId prosleđen, to je obnova postojeće licence.)
    const data = await this.buildDraftData(input, actorId);
    if (!data.ok) return data;
    const created = await this.invoiceRepo.createDraft(data.value);
    if (!created.ok) return created;
    await this.audit.log(actorId, "invoice_created", created.value);
    return Ok({ invoice: created.value, message: "Nacrt fakture je kreiran" });
  }

  async updateDraft(id: number, input: CreateInvoiceDraftDto, actorId: number): Promise<Result<InvoiceActionResultDto>> {
    if (!input.prefillFromUsage && !input.lines.length) return ErrCode(MessageCode.INVOICE_NO_LINES);
    const found = await this.invoiceRepo.findById(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    // Samo nacrt je promenljiv; izdata faktura je pravni dokument.
    if (found.value.status !== "draft") return ErrCode(MessageCode.INVOICE_NOT_DRAFT);

    const data = await this.buildDraftData(input, actorId);
    if (!data.ok) return data;
    const updated = await this.invoiceRepo.updateDraft(id, data.value);
    if (!updated.ok) return updated;
    await this.audit.log(actorId, "invoice_updated", updated.value);
    return Ok({ invoice: updated.value, message: "Nacrt fakture je izmenjen" });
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
    // Gate 3: totalMinor=0 je skoro uvek zaboravljena cena posle prefillFromUsage (placeholder 0),
    // ne stvarna namera da se izda faktura bez naplate — blokiraj izdavanje dok se cene ne popune.
    if (draft.totalMinor <= 0) {
      return ErrCode(MessageCode.INVOICE_ZERO_TOTAL);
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
    // null = a concurrent issueInvoice call already flipped this draft (race lost).
    if (!issued.value) return ErrCode(MessageCode.INVOICE_NOT_DRAFT);

    // PDF se NE čuva — deterministički je (render iz nepromenljivog snapshot-a),
    // pa se generiše on-demand pri preuzimanju. Pri izdavanju samo (best-effort)
    // pošaljemo PDF mejlom kupcu. Greška u mejlu ne poništava broj.
    await this.renderAndMail(issued.value);

    const final = await this.invoiceRepo.findById(id);
    await this.audit.log(actorId, "invoice_issued", issued.value, { number: issued.value.number });
    return Ok({ invoice: final.ok && final.value ? final.value : issued.value, message: `Faktura ${issued.value.number} je izdata` });
  }

  /** Tip dokumenta po stanju: storno → knjižno odobrenje; plaćeno → konačan račun; inače avans. */
  private docType(invoice: Invoice): InvoiceDocType {
    if (invoice.creditNoteOfId !== null) return "credit";
    return invoice.status === "paid" ? "final" : "avans";
  }

  /** Render PDF bajtove iz nepromenljivog snapshot-a fakture (ili null ako render padne). */
  private async renderPdfBytes(invoice: Invoice): Promise<Uint8Array | null> {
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
  private async renderAndMail(invoice: Invoice): Promise<void> {
    if (!invoice.buyerEmail) return;
    const pdfBytes = await this.renderPdfBytes(invoice);
    if (!pdfBytes) return;
    try {
      await this.mailClient.sendInvoice(invoice.buyerEmail, invoice, pdfBytes);
    } catch {
      // mejl je best-effort; faktura je izdata bez obzira na ishod mejla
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
    // null = a concurrent markPaid call already flipped this invoice (race lost).
    if (!updated.value) return ErrCode(MessageCode.INVOICE_NOT_ISSUED);

    // Integracija sa license lifecycle: plaćena faktura KREIRA (ako ne postoji) i
    // aktivira licencu vezanu za instituciju. Nema viseće licence pre uplate.
    let message = "Faktura je označena kao plaćena";
    // Faktura bez veze (boundType/boundId/plan) ne aktivira ništa — to je tih
    // propust koji UI mora da vidi, pa default-ujemo na "skipped".
    let licenseResult: InvoiceActionResultDto["licenseResult"] =
      (invoice.boundType && invoice.boundId && invoice.plan) ? "failed" : "skipped";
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
        if (activated.ok) {
          message = `Faktura plaćena; licenca ${licenseKey} je aktivirana za instituciju`;
          licenseResult = "applied";
        } else {
          message = `Faktura plaćena; aktivacija licence nije uspela: ${this.errText(activated.error)}`;
          licenseResult = "failed";
        }
      }
      // licenseResult ostaje "failed" ako licenseKey nije dobijen (izdavanje palo).
    }

    await this.audit.log(actorId, "invoice_paid", updated.value, { paymentRef: input.paymentRef, licenseResult });
    const refreshed = await this.invoiceRepo.findById(id);
    return Ok({ invoice: refreshed.ok && refreshed.value ? refreshed.value : updated.value, message, licenseResult });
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
      if (!voided.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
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
    if (!voided.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);

    await this.renderAndMail(creditNote.value);
    await this.audit.log(actorId, "invoice_voided", voided.value, { reason: input.reason, creditNoteId: creditNote.value.id });
    return Ok({ invoice: voided.value, message: `Izdato knjižno odobrenje ${creditNote.value.number}` });
  }

  async getPdfForDownload(id: number): Promise<Result<DownloadResult>> {
    const found = await this.invoiceRepo.findById(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    // Nacrt nema broj/snapshot → nema dokumenta za preuzimanje.
    if (found.value.status === "draft") return ErrCode(MessageCode.INVOICE_NOT_DRAFT);
    // PDF se renderuje on-demand iz nepromenljivih podataka (ne čuva se u storage).
    const pdfBytes = await this.renderPdfBytes(found.value);
    if (!pdfBytes) return ErrCode(MessageCode.INVOICE_PDF_NOT_AVAILABLE);
    return Ok({
      body: pdfBytes,
      contentType: "application/pdf",
      contentDisposition: null,
      contentLength: String(pdfBytes.byteLength),
      etag: null,
    });
  }

  async regeneratePdf(id: number): Promise<Result<Invoice>> {
    const found = await this.invoiceRepo.findById(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    if (found.value.status === "draft") return ErrCode(MessageCode.INVOICE_NOT_DRAFT);
    // PDF se ne čuva; "regeneracija" znači re-pošalji mejlom (recovery posle pada mejla).
    await this.renderAndMail(found.value);
    return Ok(found.value);
  }

  getBillingAnalytics(months: number): Promise<Result<BillingAnalyticsDto>> {
    return this.usage.getBillingAnalytics(months);
  }

  getUsageSnapshot(boundType: LicenseBoundType, boundId: number): Promise<Result<BillingUsageSnapshotDto>> {
    return this.usage.getUsageSnapshot(boundType, boundId);
  }

  getUsageForecast(boundType: LicenseBoundType, boundId: number): Promise<Result<BillingUsageForecastDto>> {
    return this.usage.getUsageForecast(boundType, boundId);
  }

  getUsageOverview(): Promise<Result<UniversityUsageOverviewDto[]>> {
    return this.usage.getUsageOverview();
  }

  getCostSummary(facultyId: number): Promise<Result<BillingCostSummaryDto>> {
    return this.usage.getCostSummary(facultyId);
  }

  captureUsageSnapshots(): Promise<Result<number>> {
    return this.usage.captureUsageSnapshots();
  }
}
