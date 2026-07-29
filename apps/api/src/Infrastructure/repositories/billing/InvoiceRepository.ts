import { and, desc, eq, ilike, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { invoices, invoiceLines, invoiceNumberSeq } from "../../db/schema";
import type { Invoice, InvoiceLine, InvoiceWithLines, SellerSnapshot } from "../../../Domain/models/Invoice";
import type {
  IInvoiceRepository, CreateInvoiceData, IssueInvoiceData, CreditNoteData,
  RevenueAnalyticsRaw, MonthlyRevenueBucket, RevenueBreakdownRow, SeatUsageRow,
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
    dunningStage: row.dunningStage ?? 0,
    dunningLastSentAt: row.dunningLastSentAt ?? null,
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

/** Buyer/money fields shared by createDraft/updateDraft/createCreditNoteInTx inserts&updates. */
function buyerAndMoneyFields(data: CreateInvoiceData | CreditNoteData) {
  return {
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
  };
}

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

  async getRevenueAnalytics(fromMonth: string, recentLimit: number): Promise<Result<RevenueAnalyticsRaw>> {
    try {
      const monthResult = await this.db.execute<{
        month: string; paid_total_minor: string | null; paid_count: string;
        issued_total_minor: string | null; issued_count: string;
      }>(sql`
        select
          to_char(m.month, 'YYYY-MM') as month,
          sum(case when i.status = 'paid' and date_trunc('month', i.paid_at) = m.month then i.total_minor else 0 end)::bigint as paid_total_minor,
          count(*) filter (where i.status = 'paid' and date_trunc('month', i.paid_at) = m.month) as paid_count,
          sum(case when i.status in ('issued', 'paid') and date_trunc('month', i.issue_date) = m.month then i.total_minor else 0 end)::bigint as issued_total_minor,
          count(*) filter (where i.status in ('issued', 'paid') and date_trunc('month', i.issue_date) = m.month) as issued_count
        from generate_series(date_trunc('month', ${fromMonth}::date), date_trunc('month', now()), interval '1 month') as m(month)
        left join ${invoices} as i
          on date_trunc('month', i.paid_at) = m.month or date_trunc('month', i.issue_date) = m.month
        group by m.month
        order by m.month asc
      `);
      const months: MonthlyRevenueBucket[] = monthResult.rows.map((r) => ({
        month: r.month,
        paidTotalMinor: Number(r.paid_total_minor ?? 0),
        paidCount: Number(r.paid_count),
        issuedTotalMinor: Number(r.issued_total_minor ?? 0),
        issuedCount: Number(r.issued_count),
      }));

      const [planResult, boundResult, outstandingResult, overdueResult, allTimeResult, recentRows] = await Promise.all([
        this.db.execute<{ plan: string | null; paid_total_minor: string; paid_count: string }>(sql`
          select plan, sum(total_minor)::bigint as paid_total_minor, count(*) as paid_count
          from ${invoices} where status = 'paid' and paid_at >= ${fromMonth}::date
          group by plan
        `),
        this.db.execute<{ bound_type: string | null; paid_total_minor: string; paid_count: string }>(sql`
          select bound_type, sum(total_minor)::bigint as paid_total_minor, count(*) as paid_count
          from ${invoices} where status = 'paid' and paid_at >= ${fromMonth}::date
          group by bound_type
        `),
        this.db.execute<{ total_minor: string; cnt: string }>(sql`
          select coalesce(sum(total_minor), 0)::bigint as total_minor, count(*) as cnt
          from ${invoices} where status = 'issued' and paid_at is null
        `),
        this.db.execute<{ total_minor: string; cnt: string }>(sql`
          select coalesce(sum(total_minor), 0)::bigint as total_minor, count(*) as cnt
          from ${invoices} where status = 'issued' and paid_at is null and due_date < current_date
        `),
        this.db.execute<{ total_minor: string }>(sql`
          select coalesce(sum(total_minor), 0)::bigint as total_minor from ${invoices} where status = 'paid'
        `),
        this.db.select().from(invoices)
          .where(eq(invoices.status, "paid"))
          .orderBy(desc(invoices.paidAt))
          .limit(recentLimit),
      ]);
      const byPlan: RevenueBreakdownRow[] = planResult.rows.map((r) => ({
        key: r.plan, paidTotalMinor: Number(r.paid_total_minor), paidCount: Number(r.paid_count),
      }));
      const byBoundType: RevenueBreakdownRow[] = boundResult.rows.map((r) => ({
        key: r.bound_type, paidTotalMinor: Number(r.paid_total_minor), paidCount: Number(r.paid_count),
      }));
      const outstandingRow = outstandingResult.rows[0];
      const overdueRow = overdueResult.rows[0];
      const allTimeRow = allTimeResult.rows[0];

      return Ok({
        months,
        byPlan,
        byBoundType,
        outstandingTotalMinor: Number(outstandingRow.total_minor),
        outstandingCount: Number(outstandingRow.cnt),
        overdueTotalMinor: Number(overdueRow.total_minor),
        overdueCount: Number(overdueRow.cnt),
        allTimePaidTotalMinor: Number(allTimeRow.total_minor),
        recentPaid: recentRows.map(rowToInvoice),
      });
    } catch (err) {
      this.logger.error("Greška pri učitavanju analitike prihoda", err);
      return Err("Greška pri učitavanju analitike prihoda", intern);
    }
  }

  /**
   * Mirrors `FacultyAnalyticsRepository.getKpiSummary`'s "license utilization" sub-query
   * (subjects created vs. the faculty's active license seat limit) — kept as a small raw
   * query here too rather than a cross-domain call, same precedent as that repository's
   * comment about `licenses` using plain snake_case DB columns.
   */
  async getFacultySeatUsage(facultyId: number): Promise<Result<SeatUsageRow>> {
    try {
      const result = await this.db.execute<{ subjects_used: number; max_subjects: number | null }>(sql`
        select
          (select count(*)::int from subjects sub join assistants a on a.id = sub.assistant_id
            where a."facultyId" = ${facultyId}) as subjects_used,
          (select max_subjects from licenses
            where bound_type = 'faculty' and bound_id = ${facultyId} and status = 'active'
            order by activated_at desc nulls last limit 1) as max_subjects
      `);
      const row = result.rows[0];
      return Ok({ subjectsUsed: row?.subjects_used ?? 0, maxSubjects: row?.max_subjects ?? null });
    } catch (err) {
      this.logger.error("Greška pri učitavanju iskorišćenosti licence", err);
      return Err("Greška pri učitavanju iskorišćenosti licence", intern);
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
          ...buyerAndMoneyFields(data),
          status: "draft",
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
          ...buyerAndMoneyFields(data),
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

  async issueInTx(data: IssueInvoiceData): Promise<Result<Invoice | null>> {
    try {
      const row = await this.db.transaction(async (tx) => {
        const seq = await this.nextSeq(tx, data.year);
        const number = `${data.year}-${String(seq).padStart(6, "0")}`;
        // Conditional on status still being "draft" — guards against a concurrent issueInvoice
        // call for the same draft winning the race and overwriting this transaction's write
        // (which would silently burn/orphan a legally-sequential invoice number).
        const [inv] = await tx.update(invoices).set({
          number,
          status: "issued",
          issueDate: data.issueDate,
          supplyDate: data.supplyDate,
          dueDate: data.dueDate,
          sellerSnapshot: data.sellerSnapshot,
          updatedAt: new Date(),
        }).where(and(eq(invoices.id, data.invoiceId), eq(invoices.status, "draft"))).returning();
        return inv;
      });
      if (!row) return Ok(null);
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

  async markPaid(id: number, paidAt: Date, paymentRef: string): Promise<Result<Invoice | null>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ status: "paid", paidAt, paymentRef, updatedAt: new Date() })
        .where(and(eq(invoices.id, id), eq(invoices.status, "issued"))).returning();
      return Ok(row ? rowToInvoice(row) : null);
    } catch (err) {
      this.logger.error("Greška pri označavanju plaćanja", err);
      return Err("Greška pri označavanju plaćanja", intern);
    }
  }

  async findOverdueForDunning(onOrBefore: string, limit: number): Promise<Result<Invoice[]>> {
    try {
      const rows = await this.db.select().from(invoices)
        .where(and(
          eq(invoices.status, "issued"),
          isNull(invoices.paidAt),
          isNotNull(invoices.dueDate),
          lte(invoices.dueDate, onOrBefore),
        ))
        // Oldest first: the most overdue invoice is the one that matters if the limit truncates.
        .orderBy(invoices.dueDate)
        .limit(limit);
      return Ok(rows.map(rowToInvoice));
    } catch (err) {
      this.logger.error("Greška pri pretrazi neplaćenih faktura", err);
      return Err("Greška pri pretrazi neplaćenih faktura", intern);
    }
  }

  async advanceDunningStage(id: number, fromStage: number, sentAt: Date): Promise<Result<boolean>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ dunningStage: fromStage + 1, dunningLastSentAt: sentAt, updatedAt: new Date() })
        // Conditional on the stage AND on still being unpaid — a payment that lands mid-send
        // must not be followed by a stage bump that implies another reminder went out.
        .where(and(
          eq(invoices.id, id),
          eq(invoices.dunningStage, fromStage),
          eq(invoices.status, "issued"),
          isNull(invoices.paidAt),
        ))
        .returning({ id: invoices.id });
      return Ok(Boolean(row));
    } catch (err) {
      this.logger.error("Greška pri evidentiranju opomene", err);
      return Err("Greška pri evidentiranju opomene", intern);
    }
  }

  async markVoid(id: number, reason: string): Promise<Result<Invoice | null>> {
    try {
      const [row] = await this.db.update(invoices)
        .set({ status: "void", voidReason: reason, voidedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(invoices.id, id), inArray(invoices.status, ["draft", "issued", "paid"]))).returning();
      return Ok(row ? rowToInvoice(row) : null);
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
          ...buyerAndMoneyFields(data),
          number,
          status: "issued",
          sellerSnapshot: data.sellerSnapshot,
          issueDate,
          supplyDate: issueDate,
          dueDate: issueDate,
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
