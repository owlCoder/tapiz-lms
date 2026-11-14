import { int, bigint, varchar, longtext, json, date, datetime, index, uniqueIndex, mysqlTable, type AnyMySqlColumn } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { licenses } from "./license.schema";
import { superAdmins } from "./auth.schema";

// Finansijski domen je izolovan u zaseban `billing` schema (ne `public` sa studentima).
// Novac je uvek u minor jedinicama (para; 100 para = 1 RSD) kao bigint — nikad float.
export const invoices = mysqlTable("billing_invoices", {
  id:                   int("id").autoincrement().primaryKey(),
  // Zvaničan, sekvencijalan broj fakture (npr. "2026-000017"). NULL dok je nacrt —
  // broj se dodeljuje tek pri izdavanju (gap-free, vidi InvoiceNumberingService).
  number:               varchar("number", { length: 32 }),
  status:               varchar("status", { length: 16 }).notNull().default("draft"),
  // NULL dok faktura nije plaćena — licenca se KREIRA i aktivira tek na markPaid
  // (može biti popunjen unapred za obnovu postojeće licence).
  licenseId:            int("license_id").references(() => licenses.id, { onDelete: "set null" }),
  // Institucija koju faktura naplaćuje (obavezno) + spec licence koja će nastati.
  boundType:            varchar("bound_type", { length: 24 }),
  boundId:              int("bound_id"),
  plan:                 varchar("plan", { length: 32 }),
  durationDays:         int("duration_days"),

  // ── Kupac (snapshot, nepromenljiv — faktura je pravni dokument) ──
  buyerName:            longtext("buyer_name"),
  buyerLegalName:       longtext("buyer_legal_name"),
  buyerAddress:         longtext("buyer_address"),
  buyerCity:            longtext("buyer_city"),
  buyerCountry:         longtext("buyer_country").default(sql`('Serbia')`).$defaultFn(() => "Serbia"),
  buyerPib:             varchar("buyer_pib", { length: 16 }),
  buyerVatId:           varchar("buyer_vat_id", { length: 24 }),
  buyerRegistrationNo:  varchar("buyer_registration_no", { length: 32 }),
  buyerEmail:           longtext("buyer_email"),

  // ── Prodavac (snapshot iz env/config-a pri izdavanju) ──
  sellerSnapshot:       json("seller_snapshot"),

  // ── Novac (int minor jedinice = para) ──
  currency:             varchar("currency", { length: 3 }).notNull().default("RSD"),
  subtotalMinor:        bigint("subtotal_minor", { mode: "number" }).notNull().default(0),
  vatRateBps:           int("vat_rate_bps").notNull().default(2000), // 2000 bps = 20.00%
  vatMinor:             bigint("vat_minor", { mode: "number" }).notNull().default(0),
  totalMinor:           bigint("total_minor", { mode: "number" }).notNull().default(0),

  // ── Datumi (NULL dok je nacrt) ──
  issueDate:            date("issue_date"),
  supplyDate:           date("supply_date"),   // datum prometa
  dueDate:              date("due_date"),       // valuta plaćanja

  pdfStorageKey:        longtext("pdf_storage_key"),
  paidAt:               datetime("paid_at", { mode: "date", fsp: 6 }),
  paymentRef:           longtext("payment_ref"),    // poziv na broj / izvod virmana

  voidReason:           longtext("void_reason"),
  voidedAt:             datetime("voided_at", { mode: "date", fsp: 6 }),
  // Knjižno odobrenje: ova faktura storni original (deli istu sekvencu brojeva).
  creditNoteOfId:       int("credit_note_of_id").references((): AnyMySqlColumn => invoices.id, { onDelete: "set null" }),

  // ── Opomene za neplaćene fakture (dunning) ──
  // Redni broj poslednje poslate opomene (0 = nijedna). Stage, ne datetime, jer se opomene
  // šalju po fiksnom rasporedu i svaka sme da ode tačno jednom — ponovno pokretanje cron-a
  // ne sme da pošalje isti nivo opomene dvaput.
  dunningStage:         int("dunning_stage").notNull().default(0),
  dunningLastSentAt:    datetime("dunning_last_sent_at", { mode: "date", fsp: 6 }),

  notes:                longtext("notes"),
  issuedBy:             int("issued_by").references(() => superAdmins.id, { onDelete: "set null" }),
  createdAt:            datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:            datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  // Gap-free: broj jedinstven kad postoji (nacrti nemaju broj).
  uniqueIndex("invoices_number_unique").on(t.number),
  index("idx_invoices_status").on(t.status),
  index("idx_invoices_license").on(t.licenseId),
  index("idx_invoices_bound").on(t.boundType, t.boundId),
]);

export const invoiceLines = mysqlTable("billing_invoice_lines", {
  id:                 int("id").autoincrement().primaryKey(),
  invoiceId:          int("invoice_id").notNull().references(() => invoices.id, { onDelete: "cascade" }),
  description:        longtext("description").notNull(),
  quantity:           int("quantity").notNull().default(1),
  unitPriceMinor:     bigint("unit_price_minor", { mode: "number" }).notNull(),
  lineSubtotalMinor:  bigint("line_subtotal_minor", { mode: "number" }).notNull(),
  vatRateBps:         int("vat_rate_bps").notNull().default(2000),
  lineVatMinor:       bigint("line_vat_minor", { mode: "number" }).notNull(),
  lineTotalMinor:     bigint("line_total_minor", { mode: "number" }).notNull(),
  sortOrder:          int("sort_order").notNull().default(0),
}, (t) => [
  index("idx_invoice_lines_invoice").on(t.invoiceId),
]);

// Per-godina brojač za gap-free, concurrency-safe numerisanje (upsert lock serijalizuje).
export const invoiceNumberSeq = mysqlTable("billing_invoice_number_seq", {
  year:    int("year").primaryKey(),
  lastSeq: int("last_seq").notNull().default(0),
});

export type InvoiceRow = typeof invoices.$inferSelect;
export type InvoiceLineRow = typeof invoiceLines.$inferSelect;
