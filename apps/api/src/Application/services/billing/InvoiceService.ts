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
import type { BillingAnalyticsDto } from "../../../Domain/dto/billing/billingAnalyticsDtos";
import type { BillingUsageSnapshotDto, UniversityUsageOverviewDto } from "../../../Domain/dto/billing/billingUsageDtos";
import type { BillingUsageForecastDto } from "../../../Domain/dto/billing/billingForecastDtos";
import type { BillingCostSummaryDto } from "../../../Domain/dto/billing/billingCostSummaryDto";
import type { IUsageSnapshotRepository } from "../../../Domain/repositories/billing/IUsageSnapshotRepository";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { totalsAreConsistent } from "../../../shared/money";
import type { InvoicePdfClient } from "./InvoicePdfClient";
import type { InvoiceMailClient } from "./InvoiceMailClient";
import { BillingAuditLogger } from "./BillingAuditLogger";
import { BillingUsageService } from "./BillingUsageService";
import { InvoiceDocumentRenderer } from "./InvoiceDocumentRenderer";
import { InvoiceLicenseActivator } from "./InvoiceLicenseActivator";
import { DEFAULT_DUE_DAYS, addDaysISO, buildCreditNoteData, computeDraftData, usageLinesFromSnapshot } from "./invoiceDraftData";

/**
 * Invoice lifecycle (draft → issued → paid / void). Rendering, license activation and the
 * money math live in focused collaborators; this class owns state transitions and auditing.
 */

export class InvoiceService implements IInvoiceService {
  private readonly audit: BillingAuditLogger;
  private readonly usage: BillingUsageService;
  private readonly documents: InvoiceDocumentRenderer;
  private readonly licenses: InvoiceLicenseActivator;

  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    licenseService: ILicenseService,
    pdfClient: InvoicePdfClient,
    mailClient: InvoiceMailClient,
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
    this.documents = new InvoiceDocumentRenderer(invoiceRepo, pdfClient, mailClient, seller);
    this.licenses = new InvoiceLicenseActivator(invoiceRepo, licenseService);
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

  listInvoices(query?: InvoiceListQueryDto): Promise<Result<Invoice[]>> {
    return this.invoiceRepo.list(query);
  }

  async getInvoice(id: number): Promise<Result<InvoiceWithLines>> {
    const found = await this.invoiceRepo.findByIdWithLines(id);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
    return Ok(found.value);
  }

  /** Linije nacrta (ručne ili iz potrošnje) → repo podaci sa izračunatim iznosima. */
  private async buildDraftData(input: CreateInvoiceDraftDto, actorId: number): Promise<Result<CreateInvoiceData>> {
    if (!input.prefillFromUsage) return Ok(computeDraftData(input, input.lines, actorId));
    // Manual lines + prefillFromUsage together is caller confusion, not a silent override —
    // surface it instead of discarding whatever the caller sent.
    if (input.lines.length) return ErrCode(MessageCode.INVOICE_PREFILL_WITH_MANUAL_LINES);
    const snapshot = await this.getUsageSnapshot(input.boundType, input.boundId);
    if (!snapshot.ok) return snapshot as unknown as Result<CreateInvoiceData>;
    return Ok(computeDraftData(input, usageLinesFromSnapshot(snapshot.value), actorId));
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
    await this.documents.renderAndMail(issued.value);

    const final = await this.invoiceRepo.findById(id);
    await this.audit.log(actorId, "invoice_issued", issued.value, { number: issued.value.number });
    return Ok({ invoice: final.ok && final.value ? final.value : issued.value, message: `Faktura ${issued.value.number} je izdata` });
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

    const { message, licenseResult } = await this.licenses.applyForPaidInvoice(invoice, actorId);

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
    const creditData = buildCreditNoteData(original, input.reason, actorId, this.seller);
    const creditNote = await this.invoiceRepo.createCreditNoteInTx(creditData, now.getFullYear());
    if (!creditNote.ok) return creditNote;

    const voided = await this.invoiceRepo.markVoid(id, input.reason);
    if (!voided.ok) return voided;
    if (!voided.value) return ErrCode(MessageCode.INVOICE_NOT_FOUND);

    await this.documents.renderAndMail(creditNote.value);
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
    const pdfBytes = await this.documents.renderPdfBytes(found.value);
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
    await this.documents.renderAndMail(found.value);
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
