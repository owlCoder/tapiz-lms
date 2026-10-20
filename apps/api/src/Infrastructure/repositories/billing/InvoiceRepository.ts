import { and, desc, eq, inArray, isNotNull, isNull, lte, like, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { invoices, invoiceLines, invoiceNumberSeq, subjects, assistants, licenses } from "../../db/schema";
import type { Invoice, InvoiceLine, InvoiceWithLines, SellerSnapshot } from "../../../Domain/models/Invoice";
import type {
  IInvoiceRepository, CreateInvoiceData, IssueInvoiceData, CreditNoteData,
  RevenueAnalyticsRaw, MonthlyRevenueBucket, RevenueBreakdownRow, SeatUsageRow,
} from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { InvoiceListQueryDto } from "../../../Domain/dto/billing/invoiceDtos";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

type InvoiceRow = typeof invoices.$inferSelect;
type LineRow = typeof invoiceLines.$inferSelect;

function rowToInvoice(row: InvoiceRow): Invoice {
  const dateOnly = (value: Date | null) => value ? value.toISOString().slice(0, 10) : null;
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
    issueDate: dateOnly(row.issueDate),
    supplyDate: dateOnly(row.supplyDate),
    dueDate: dateOnly(row.dueDate),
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

const dateOnlyInput = (value: string | null | undefined): Date | null | undefined =>
  value == null ? value : new Date(`${value}T00:00:00.000Z`);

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
      if (query.year) filters.push(like(invoices.number, `${query.year}-%`));
      if (query.search) {
        const pattern = `%${query.search}%`;
        const lowered = pattern.toLowerCase();
        filters.push(or(sql`lower(${invoices.number}) like ${lowered}`, sql`lower(${invoices.buyerLegalName}) like ${lowered}`, sql`lower(${invoices.buyerName}) like ${lowered}`)!);
      }
      const rows = await this.db.select().from(invoices)
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(invoices.createdAt))
        .limit(500);
      return Ok(rows.map(rowToInvoice));
    } catch (err) {
      this.logger.error("[InvoiceRepository.list]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async getRevenueAnalytics(fromMonth: string, recentLimit: number): Promise<Result<RevenueAnalyticsRaw>> {
    try {
      type MonthRow = {
        month: string; paid_total_minor: string | null; paid_count: string;
        issued_total_minor: string | null; issued_count: string;
      };
      const [monthRows] = await this.db.execute<MonthRow>(sql`
        WITH RECURSIVE months (month_start) AS (
          SELECT CAST(CONCAT(${fromMonth}, '-01') AS DATE)
          UNION ALL SELECT DATE_ADD(month_start, INTERVAL 1 MONTH) FROM months
          WHERE month_start < DATE_FORMAT(CURRENT_DATE, '%Y-%m-01')
        )
        select
          DATE_FORMAT(m.month_start, '%Y-%m') as month,
          SUM(CASE WHEN i.status = 'paid' AND DATE_FORMAT(i.paid_at, '%Y-%m') = DATE_FORMAT(m.month_start, '%Y-%m') THEN i.total_minor ELSE 0 END) as paid_total_minor,
          SUM(CASE WHEN i.status = 'paid' AND DATE_FORMAT(i.paid_at, '%Y-%m') = DATE_FORMAT(m.month_start, '%Y-%m') THEN 1 ELSE 0 END) as paid_count,
          SUM(CASE WHEN i.status IN ('issued', 'paid') AND DATE_FORMAT(i.issue_date, '%Y-%m') = DATE_FORMAT(m.month_start, '%Y-%m') THEN i.total_minor ELSE 0 END) as issued_total_minor,
          SUM(CASE WHEN i.status IN ('issued', 'paid') AND DATE_FORMAT(i.issue_date, '%Y-%m') = DATE_FORMAT(m.month_start, '%Y-%m') THEN 1 ELSE 0 END) as issued_count
        from months as m
        left join ${invoices} as i
          on DATE_FORMAT(i.paid_at, '%Y-%m') = DATE_FORMAT(m.month_start, '%Y-%m') OR DATE_FORMAT(i.issue_date, '%Y-%m') = DATE_FORMAT(m.month_start, '%Y-%m')
        group by m.month_start
        order by m.month_start asc
      `) as unknown as [MonthRow[], unknown];
      const months: MonthlyRevenueBucket[] = monthRows.map((r) => ({
        month: r.month,
        paidTotalMinor: Number(r.paid_total_minor ?? 0),
        paidCount: Number(r.paid_count),
        issuedTotalMinor: Number(r.issued_total_minor ?? 0),
        issuedCount: Number(r.issued_count),
      }));

      const [planExec, boundExec, outstandingExec, overdueExec, allTimeExec, recentRows] = await Promise.all([
        this.db.execute<{ plan: string | null; paid_total_minor: string; paid_count: string }>(sql`
          select plan, sum(total_minor) as paid_total_minor, count(*) as paid_count
          from ${invoices} where status = 'paid' and paid_at >= CAST(CONCAT(${fromMonth}, '-01') AS DATE)
          group by plan
        `),
        this.db.execute<{ bound_type: string | null; paid_total_minor: string; paid_count: string }>(sql`
          select bound_type, sum(total_minor) as paid_total_minor, count(*) as paid_count
          from ${invoices} where status = 'paid' and paid_at >= CAST(CONCAT(${fromMonth}, '-01') AS DATE)
          group by bound_type
        `),
        this.db.execute<{ total_minor: string; cnt: string }>(sql`
          select coalesce(sum(total_minor), 0) as total_minor, count(*) as cnt
          from ${invoices} where status = 'issued' and paid_at is null
        `),
        this.db.execute<{ total_minor: string; cnt: string }>(sql`
          select coalesce(sum(total_minor), 0) as total_minor, count(*) as cnt
          from ${invoices} where status = 'issued' and paid_at is null and due_date < CURRENT_DATE
        `),
        this.db.execute<{ total_minor: string }>(sql`
          select coalesce(sum(total_minor), 0) as total_minor from ${invoices} where status = 'paid'
        `),
        this.db.select().from(invoices)
          .where(eq(invoices.status, "paid"))
          .orderBy(desc(invoices.paidAt))
          .limit(recentLimit),
      ]);
      type PlanRow = { plan: string | null; paid_total_minor: string; paid_count: string };
      type BoundRow = { bound_type: string | null; paid_total_minor: string; paid_count: string };
      type TotalCountRow = { total_minor: string; cnt: string };
      const [planRowsResult] = planExec as unknown as [PlanRow[], unknown];
      const [boundRowsResult] = boundExec as unknown as [BoundRow[], unknown];
      const [outstandingRowsResult] = outstandingExec as unknown as [TotalCountRow[], unknown];
      const [overdueRowsResult] = overdueExec as unknown as [TotalCountRow[], unknown];
      const [allTimeRowsResult] = allTimeExec as unknown as [{ total_minor: string }[], unknown];
      const byPlan: RevenueBreakdownRow[] = planRowsResult.map((r) => ({
        key: r.plan, paidTotalMinor: Number(r.paid_total_minor), paidCount: Number(r.paid_count),
      }));
      const byBoundType: RevenueBreakdownRow[] = boundRowsResult.map((r) => ({
        key: r.bound_type, paidTotalMinor: Number(r.paid_total_minor), paidCount: Number(r.paid_count),
      }));
      const outstandingRow = outstandingRowsResult[0]!;
      const overdueRow = overdueRowsResult[0]!;
      const allTimeRow = allTimeRowsResult[0]!;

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
      this.logger.error("[InvoiceRepository.getRevenueAnalytics]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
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
      const [rows] = await this.db.execute<{ subjects_used: number; max_subjects: number | null }>(sql`
        select
          (select count(*) from ${subjects} sub join ${assistants} a on a.id = sub.assistant_id
            where a.facultyId = ${facultyId}) as subjects_used,
          (select max_subjects from ${licenses}
            where bound_type = 'faculty' and bound_id = ${facultyId} and status = 'active'
            order by activated_at desc limit 1) as max_subjects
      `) as unknown as [Array<{ subjects_used: number; max_subjects: number | null }>, unknown];
      const row = rows[0];
      return Ok({ subjectsUsed: row?.subjects_used ?? 0, maxSubjects: row?.max_subjects ?? null });
    } catch (err) {
      this.logger.error("[InvoiceRepository.getFacultySeatUsage]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findById(id: number): Promise<Result<Invoice | null>> {
    try {
      const rows = await this.db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
      return Ok(rows[0] ? rowToInvoice(rows[0]) : null);
    } catch (err) {
      this.logger.error("[InvoiceRepository.findById]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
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
      this.logger.error("[InvoiceRepository.findByIdWithLines]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async createDraft(data: CreateInvoiceData): Promise<Result<InvoiceWithLines>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        const inv = await insertAndReturn(tx, invoices, {
          ...buyerAndMoneyFields(data),
          status: "draft",
          issuedBy: data.issuedBy ?? null,
        });
        const lineRows = await this.insertLines(tx, inv.id, data);
        return { ...rowToInvoice(inv), lines: lineRows.map(rowToLine) };
      });
      return Ok(result);
    } catch (err) {
      this.logger.error("[InvoiceRepository.createDraft]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async updateDraft(id: number, data: CreateInvoiceData): Promise<Result<InvoiceWithLines>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        // Update polja nacrta (number/status/sellerSnapshot ostaju netaknuti).
        const [inv] = await updateAndReturn(tx, invoices, {
          ...buyerAndMoneyFields(data),
          updatedAt: new Date(),
        }, eq(invoices.id, id));
        if (!inv) return null;
        // Zameni stavke: obriši stare → ubaci nove (isti helper kao createDraft).
        await tx.delete(invoiceLines).where(eq(invoiceLines.invoiceId, id));
        const lineRows = await this.insertLines(tx, id, data);
        return { ...rowToInvoice(inv), lines: lineRows.map(rowToLine) };
      });
      if (!result) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(result);
    } catch (err) {
      this.logger.error("[InvoiceRepository.updateDraft]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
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
        const [inv] = await updateAndReturn(tx, invoices, {
          number,
          status: "issued",
          issueDate: dateOnlyInput(data.issueDate),
          supplyDate: dateOnlyInput(data.supplyDate),
          dueDate: dateOnlyInput(data.dueDate),
          sellerSnapshot: data.sellerSnapshot,
          updatedAt: new Date(),
        }, and(eq(invoices.id, data.invoiceId), eq(invoices.status, "draft"))!);
        return inv;
      });
      if (!row) return Ok(null);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("[InvoiceRepository.issueInTx]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async setPdfStorageKey(id: number, key: string): Promise<Result<Invoice>> {
    try {
      const [row] = await updateAndReturn(this.db, invoices, { pdfStorageKey: key, updatedAt: new Date() }, eq(invoices.id, id));
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("[InvoiceRepository.setPdfStorageKey]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async setLicenseId(id: number, licenseId: number): Promise<Result<Invoice>> {
    try {
      const [row] = await updateAndReturn(this.db, invoices, { licenseId, updatedAt: new Date() }, eq(invoices.id, id));
      if (!row) return ErrCode(MessageCode.INVOICE_NOT_FOUND);
      return Ok(rowToInvoice(row));
    } catch (err) {
      this.logger.error("[InvoiceRepository.setLicenseId]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async markPaid(id: number, paidAt: Date, paymentRef: string): Promise<Result<Invoice | null>> {
    try {
      const [row] = await updateAndReturn(this.db, invoices, { status: "paid", paidAt, paymentRef, updatedAt: new Date() }, and(eq(invoices.id, id), eq(invoices.status, "issued"))!);
      return Ok(row ? rowToInvoice(row) : null);
    } catch (err) {
      this.logger.error("[InvoiceRepository.markPaid]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findOverdueForDunning(onOrBefore: string, limit: number): Promise<Result<Invoice[]>> {
    try {
      const rows = await this.db.select().from(invoices)
        .where(and(
          eq(invoices.status, "issued"),
          isNull(invoices.paidAt),
          isNotNull(invoices.dueDate),
          lte(invoices.dueDate, dateOnlyInput(onOrBefore)!),
        ))
        // Oldest first: the most overdue invoice is the one that matters if the limit truncates.
        .orderBy(invoices.dueDate)
        .limit(limit);
      return Ok(rows.map(rowToInvoice));
    } catch (err) {
      this.logger.error("[InvoiceRepository.findOverdueForDunning]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async advanceDunningStage(id: number, fromStage: number, sentAt: Date): Promise<Result<boolean>> {
    try {
      const [row] = await updateAndReturn(this.db, invoices,
        { dunningStage: fromStage + 1, dunningLastSentAt: sentAt, updatedAt: new Date() },
        // Conditional on the stage AND on still being unpaid — a payment that lands mid-send
        // must not be followed by a stage bump that implies another reminder went out.
        and(
          eq(invoices.id, id),
          eq(invoices.dunningStage, fromStage),
          eq(invoices.status, "issued"),
          isNull(invoices.paidAt),
        )!);
      return Ok(Boolean(row));
    } catch (err) {
      this.logger.error("[InvoiceRepository.advanceDunningStage]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async markVoid(id: number, reason: string): Promise<Result<Invoice | null>> {
    try {
      const [row] = await updateAndReturn(this.db, invoices,
        { status: "void", voidReason: reason, voidedAt: new Date(), updatedAt: new Date() },
        and(eq(invoices.id, id), inArray(invoices.status, ["draft", "issued", "paid"]))!);
      return Ok(row ? rowToInvoice(row) : null);
    } catch (err) {
      this.logger.error("[InvoiceRepository.markVoid]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async createCreditNoteInTx(data: CreditNoteData, year: number): Promise<Result<InvoiceWithLines>> {
    try {
      const result = await this.db.transaction(async (tx) => {
        const seq = await this.nextSeq(tx, year);
        const number = `${year}-${String(seq).padStart(6, "0")}`;
        const issueDate = new Date().toISOString().slice(0, 10);
        const inv = await insertAndReturn(tx, invoices, {
          ...buyerAndMoneyFields(data),
          number,
          status: "issued",
          sellerSnapshot: data.sellerSnapshot,
          issueDate: dateOnlyInput(issueDate),
          supplyDate: dateOnlyInput(issueDate),
          dueDate: dateOnlyInput(issueDate),
          issuedBy: data.issuedBy ?? null,
          creditNoteOfId: data.creditNoteOfId,
        });
        const lineRows = await this.insertLines(tx, inv.id, data);
        return { ...rowToInvoice(inv), lines: lineRows.map(rowToLine) };
      });
      return Ok(result);
    } catch (err) {
      this.logger.error("[InvoiceRepository.createCreditNoteInTx]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  // ── interno ────────────────────────────────────────────────────────────────

  /** Gap-free, concurrency-safe sledeći redni broj za godinu (upsert lock serijalizuje). */
  private async nextSeq(tx: Parameters<Parameters<Db["transaction"]>[0]>[0], year: number): Promise<number> {
    await tx
      .insert(invoiceNumberSeq)
      .values({ year, lastSeq: 1 })
      .onDuplicateKeyUpdate({ set: { lastSeq: sql`${invoiceNumberSeq.lastSeq} + 1` } });
    const [seqRow] = await tx.select().from(invoiceNumberSeq)
      .where(eq(invoiceNumberSeq.year, year)).for("update");
    if (!seqRow) throw new Error(`Could not lock invoice sequence for year ${year}`);
    return seqRow.lastSeq;
  }

  private async insertLines(
    tx: Parameters<Parameters<Db["transaction"]>[0]>[0],
    invoiceId: number,
    data: CreateInvoiceData,
  ): Promise<LineRow[]> {
    if (!data.lines.length) return [];
    const rows: LineRow[] = [];
    for (const [idx, l] of data.lines.entries()) rows.push(await insertAndReturn(tx, invoiceLines, {
        invoiceId,
        description: l.description,
        quantity: l.quantity,
        unitPriceMinor: l.unitPriceMinor,
        lineSubtotalMinor: l.lineSubtotalMinor,
        vatRateBps: l.vatRateBps ?? data.vatRateBps,
        lineVatMinor: l.lineVatMinor,
        lineTotalMinor: l.lineTotalMinor,
        sortOrder: idx,
      }));
    return rows;
  }
}
