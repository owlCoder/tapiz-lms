import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { invoices, invoiceLines, invoiceNumberSeq } from "../../db/schema";
import type { Invoice, InvoiceLine, InvoiceWithLines, SellerSnapshot } from "../../../Domain/models/Invoice";
import type {
  IInvoiceRepository, CreateInvoiceData, IssueInvoiceData, CreditNoteData,
} from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { InvoiceListQueryDto } from "../../../Domain/dto/billing/invoiceDtos";
import { Err, Ok, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";

type InvoiceRow = typeof invoices.$inferSelect;
type LineRow = typeof invoiceLines.$inferSelect;

function rowToInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    number: row.number ?? null,
    status: row.status as Invoice["status"],
    licenseId: row.licenseId ?? null,
    boundType: row.boundType as Invoice["boundType"],
    boundId: row.boundId ?? null,
    plan: row.plan ?? null,
    durationDays: row.durationDays ?? null,
    buyerName: row.buyerName ?? null,
    buyerLegalName: row.buyerLegalName ?? null,
    buyerAddress: row.buyerAddress ?? null,
    buyerCity: row.buyerCity ?? null,
    buyerCountry: row.buyerCountry ?? null,
    buyerPib: row.buyerPib ?? null,
    buyerVatId: row.buyerVatId ?? null,
    buyerRegistrationNo: row.buyerRegistrationNo ?? null,
    buyerEmail: row.buyerEmail ?? null,
    sellerSnapshot: (row.sellerSnapshot as SellerSnapshot | null) ?? null,
    currency: row.currency,
    subtotalMinor: row.subtotalMinor,
    vatRateBps: row.vatRateBps,
    vatMinor: row.vatMinor,
    totalMinor: row.totalMinor,
    issueDate: row.issueDate ?? null,
    supplyDate: row.supplyDate ?? null,
    dueDate: row.dueDate ?? null,
    pdfStorageKey: row.pdfStorageKey ?? null,
    paidAt: row.paidAt ?? null,
    paymentRef: row.paymentRef ?? null,
    voidReason: row.voidReason ?? null,
    voidedAt: row.voidedAt ?? null,
    creditNoteOfId: row.creditNoteOfId ?? null,
    notes: row.notes ?? null,
    issuedBy: row.issuedBy ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToLine(row: LineRow): InvoiceLine {
  return {
    id: row.id,
    invoiceId: row.invoiceId,
    description: row.description,
    quantity: row.quantity,
    unitPriceMinor: row.unitPriceMinor,
    lineSubtotalMinor: row.lineSubtotalMinor,
    vatRateBps: row.vatRateBps,
    lineVatMinor: row.lineVatMinor,
    lineTotalMinor: row.lineTotalMinor,
    sortOrder: row.sortOrder,
  };
}

const intern = StatusByCode[ErrorCode.INTERNAL];

export class InvoiceRepository implements IInvoiceRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async list(query: InvoiceListQueryDto = {}): Promise<Result<Invoice[]>> {
    try {
      const filters = [];
      if (query.status) filters.push(eq(invoices.status, query.status));
      if (query.licenseId) filters.push(eq(invoices.licenseId, query.licenseId));
      if (query.boundType) filters.push(eq(invoices.boundType, query.boundType));
      if (typeof query.boundId === "number") filters.push(eq(invoices.boundId, query.boundId));
      if (query.year) filters.push(ilike(invoices.number, `${query.year}-%`));
      if (query.search) {
        const pattern = `%${query.search}%`;
        filters.push(or(ilike(invoices.number, pattern), ilike(invoices.buyerLegalName, pattern), ilike(invoices.buyerName, pattern))!);
      }
      const rows = await this.db.select().from(invoices)
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(invoices.createdAt))
        .limit(500);
      return Ok(rows.map(rowToInvoice));
    } catch (err) {
      this.logger.error("Greška pri učitavanju faktura", err);
      return Err("Greška pri učitavanju faktura", intern);
    }
  }

  async findById(id: number): Promise<Result<Invoice | null>> {
    try {
      const rows = await this.db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
      return Ok(rows[0] ? rowToInvoice(rows[0]) : null);
    } catch (err) {
      this.logger.error("Greška pri učitavanju fakture", err);
      return Err("Greška pri učitavanju fakture", intern);
    }
  }

  async findByIdWithLines(id: number): Promise<Result<InvoiceWithLines | null>> {
    try {
      const rows = await this.db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
      if (!rows[0]) return Ok(null);
      const lineRows = await this.db.select().from(invoiceLines)
        .where(eq(invoiceLines.invoiceId, id)).orderBy(invoiceLines.sortOrder);
      return Ok({ ...rowToInvoice(rows[0]), lines: lineRows.map(rowToLine) });
    } catch (err) {
      this.logger.error("Greška pri učitavanju fakture", err);
      return Err("Greška pri učitavanju fakture", intern);
    }
  }

  async createDraft(data: CreateInvoiceData): Promise<Result<InvoiceWithLines>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        const [inv] = await tx.insert(invoices).values({
          licenseId: data.licenseId ?? null,
          status: "draft",
          boundType: data.boundType,
          boundId: data.boundId,
          plan: data.plan ?? null,
          durationDays: data.durationDays ?? null,
          buyerName: data.buyerName ?? null,
          buyerLegalName: data.buyerLegalName ?? null,
          buyerAddress: data.buyerAddress ?? null,
          buyerCity: data.buyerCity ?? null,
          buyerCountry: data.buyerCountry ?? "Serbia",
          buyerPib: data.buyerPib ?? null,
          buyerVatId: data.buyerVatId ?? null,
          buyerRegistrationNo: data.buyerRegistrationNo ?? null,
          buyerEmail: data.buyerEmail ?? null,
          currency: data.currency,
          vatRateBps: data.vatRateBps,
          subtotalMinor: data.subtotalMinor,
          vatMinor: data.vatMinor,
          totalMinor: data.totalMinor,
          notes: data.notes ?? null,
          issuedBy: data.issuedBy ?? null,
        }).returning();
        const lineRows = await this.insertLines(tx, inv.id, data);
        return { ...rowToInvoice(inv), lines: lineRows.map(rowToLine) };
      });
      return Ok(result);
    } catch (err) {
      this.logger.error("Greška pri kreiranju nacrta fakture", err);
      return Err("Greška pri kreiranju nacrta fakture", intern);
    }
  }

  async updateDraft(id: number, data: CreateInvoiceData): Promise<Result<InvoiceWithLines>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        // Update polja nacrta (number/status/sellerSnapshot ostaju netaknuti).
        const [inv] = await tx.update(invoices).set({
          licenseId: data.licenseId ?? null,
          boundType: data.boundType,
          boundId: data.boundId,
          plan: data.plan ?? null,
          durationDays: data.durationDays ?? null,
          buyerName: data.buyerName ?? null,
          buyerLegalName: data.buyerLegalName ?? null,
          buyerAddress: data.buyerAddress ?? null,
          buyerCity: data.buyerCity ?? null,
          buyerCountry: data.buyerCountry ?? "Serbia",
          buyerPib: data.buyerPib ?? null,
          buyerVatId: data.buyerVatId ?? null,
          buyerRegistrationNo: data.buyerRegistrationNo ?? null,
          buyerEmail: data.buyerEmail ?? null,
          currency: data.currency,
          vatRateBps: data.vatRateBps,
          subtotalMinor: data.subtotalMinor,
          vatMinor: data.vatMinor,
          totalMinor: data.totalMinor,
          notes: data.notes ?? null,
          updatedAt: new Date(),
        }).where(eq(invoices.id, id)).returning();
        if (!inv) return null;
        // Zameni stavke: obriši stare → ubaci nove (isti helper kao createDraft).
        await tx.delete(invoiceLines).where(eq(invoiceLines.invoiceId, id));
        const lineRows = await this.insertLines(tx, id, data);
        return { ...rowToInvoice(inv), lines: lineRows.map(rowToLine) };
      });
      if (!result) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(result);
    } catch (err) {
      this.logger.error("Greška pri izmeni nacrta fakture", err);
      return Err("Greška pri izmeni nacrta fakture", intern);
    }
  }

  async issueInTx(data: IssueInvoiceData): Promise<Result<Invoice>> {
    try {
      const row = await this.db.transaction(async (tx) => {
        const seq = await this.nextSeq(tx, data.year);
        const number = `${data.year}-${String(seq).padStart(6, "0")}`;
        const [inv] = await tx.update(invoices).set({
          number,
          status: "issued",
          issueDate: data.issueDate,
          supplyDate: data.supplyDate,
          dueDate: data.dueDate,
          sellerSnapshot: data.sellerSnapshot,
          updatedAt: new Date(),
        }).where(eq(invoices.id, data.invoiceId)).returning();
        return inv;
      });
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("Greška pri izdavanju fakture", err);
      return Err("Greška pri izdavanju fakture", intern);
    }
  }

  async setPdfStorageKey(id: number, key: string): Promise<Result<Invoice>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ pdfStorageKey: key, updatedAt: new Date() })
        .where(eq(invoices.id, id)).returning();
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("Greška pri upisu PDF ključa", err);
      return Err("Greška pri upisu PDF ključa", intern);
    }
  }

  async setLicenseId(id: number, licenseId: number): Promise<Result<Invoice>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ licenseId, updatedAt: new Date() })
        .where(eq(invoices.id, id)).returning();
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("Greška pri vezivanju licence za fakturu", err);
      return Err("Greška pri vezivanju licence za fakturu", intern);
    }
  }

  async markPaid(id: number, paidAt: Date, paymentRef: string): Promise<Result<Invoice>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ status: "paid", paidAt, paymentRef, updatedAt: new Date() })
        .where(eq(invoices.id, id)).returning();
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("Greška pri označavanju plaćanja", err);
      return Err("Greška pri označavanju plaćanja", intern);
    }
  }

  async markVoid(id: number, reason: string): Promise<Result<Invoice>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ status: "void", voidReason: reason, voidedAt: new Date(), updatedAt: new Date() })
        .where(eq(invoices.id, id)).returning();
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("Greška pri storniranju fakture", err);
      return Err("Greška pri storniranju fakture", intern);
    }
  }

  async createCreditNoteInTx(data: CreditNoteData, year: number): Promise<Result<InvoiceWithLines>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        const seq = await this.nextSeq(tx, year);
        const number = `${year}-${String(seq).padStart(6, "0")}`;
        const issueDate = new Date().toISOString().slice(0, 10);
        const [inv] = await tx.insert(invoices).values({
          number,
          status: "issued",
          licenseId: data.licenseId ?? null,
          boundType: data.boundType,
          boundId: data.boundId,
          plan: data.plan ?? null,
          durationDays: data.durationDays ?? null,
          buyerName: data.buyerName ?? null,
          buyerLegalName: data.buyerLegalName ?? null,
          buyerAddress: data.buyerAddress ?? null,
          buyerCity: data.buyerCity ?? null,
          buyerCountry: data.buyerCountry ?? "Serbia",
          buyerPib: data.buyerPib ?? null,
          buyerVatId: data.buyerVatId ?? null,
          buyerRegistrationNo: data.buyerRegistrationNo ?? null,
          buyerEmail: data.buyerEmail ?? null,
          sellerSnapshot: data.sellerSnapshot,
          currency: data.currency,
          vatRateBps: data.vatRateBps,
          subtotalMinor: data.subtotalMinor,
          vatMinor: data.vatMinor,
          totalMinor: data.totalMinor,
          issueDate,
          supplyDate: issueDate,
          dueDate: issueDate,
          notes: data.notes ?? null,
          issuedBy: data.issuedBy ?? null,
          creditNoteOfId: data.creditNoteOfId,
        }).returning();
        const lineRows = await this.insertLines(tx, inv.id, data);
        return { ...rowToInvoice(inv), lines: lineRows.map(rowToLine) };
      });
      return Ok(result);
    } catch (err) {
      this.logger.error("Greška pri kreiranju knjižnog odobrenja", err);
      return Err("Greška pri kreiranju knjižnog odobrenja", intern);
    }
  }

  // ── interno ────────────────────────────────────────────────────────────────

  /** Gap-free, concurrency-safe sledeći redni broj za godinu (upsert lock serijalizuje). */
  private async nextSeq(tx: Parameters<Parameters<Db["transaction"]>[0]>[0], year: number): Promise<number> {
    const [seqRow] = await tx
      .insert(invoiceNumberSeq)
      .values({ year, lastSeq: 1 })
      .onConflictDoUpdate({
        target: invoiceNumberSeq.year,
        set: { lastSeq: sql`${invoiceNumberSeq.lastSeq} + 1` },
      })
      .returning({ lastSeq: invoiceNumberSeq.lastSeq });
    return seqRow.lastSeq;
  }

  private async insertLines(
    tx: Parameters<Parameters<Db["transaction"]>[0]>[0],
    invoiceId: number,
    data: CreateInvoiceData,
  ): Promise<LineRow[]> {
    if (!data.lines.length) return [];
    return tx.insert(invoiceLines).values(
      data.lines.map((l, idx) => ({
        invoiceId,
        description: l.description,
        quantity: l.quantity,
        unitPriceMinor: l.unitPriceMinor,
        lineSubtotalMinor: l.lineSubtotalMinor,
        vatRateBps: l.vatRateBps ?? data.vatRateBps,
        lineVatMinor: l.lineVatMinor,
        lineTotalMinor: l.lineTotalMinor,
        sortOrder: idx,
      })),
    ).returning();
  }
}
