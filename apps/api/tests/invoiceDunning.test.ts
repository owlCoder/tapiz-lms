import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import type { Invoice } from "../src/Domain/models/Invoice";
import type { IInvoiceRepository } from "../src/Domain/repositories/billing/IInvoiceRepository";
import type { ILogger } from "../src/Domain/ports/ILogger";
import type { InvoiceMailClient } from "../src/Application/services/billing/InvoiceMailClient";
import {
  DUNNING_SCHEDULE,
  InvoiceDunningService,
} from "../src/Application/services/billing/InvoiceDunningService";

const NOW = new Date("2026-07-29T09:00:00.000Z");

/** `days` before NOW, as a YYYY-MM-DD due date. */
function dueDaysAgo(days: number): string {
  const date = new Date(NOW);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function invoiceOf(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 1,
    number: "2026-000017",
    status: "issued",
    licenseId: null,
    boundType: null,
    boundId: null,
    plan: null,
    durationDays: null,
    buyerName: "Kupac",
    buyerLegalName: null,
    buyerAddress: null,
    buyerCity: null,
    buyerCountry: null,
    buyerPib: null,
    buyerVatId: null,
    buyerRegistrationNo: null,
    buyerEmail: "kupac@example.com",
    sellerSnapshot: null,
    currency: "RSD",
    subtotalMinor: 100_000,
    vatRateBps: 2000,
    vatMinor: 20_000,
    totalMinor: 120_000,
    issueDate: null,
    supplyDate: null,
    dueDate: dueDaysAgo(10),
    pdfStorageKey: null,
    paidAt: null,
    paymentRef: null,
    voidReason: null,
    voidedAt: null,
    creditNoteOfId: null,
    dunningStage: 0,
    dunningLastSentAt: null,
    notes: null,
    issuedBy: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

const logger: ILogger = {
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
} as unknown as ILogger;

interface Harness {
  service: InvoiceDunningService;
  sends: { to: string; daysOverdue: number; stage: number }[];
  advances: { id: number; fromStage: number }[];
}

function harness(
  invoices: Invoice[],
  options: { mailEnabled?: boolean; sendThrows?: boolean; advanceReturns?: boolean } = {},
): Harness {
  const sends: Harness["sends"] = [];
  const advances: Harness["advances"] = [];

  const repo = {
    findOverdueForDunning: async () => ({ ok: true as const, value: invoices }),
    advanceDunningStage: async (id: number, fromStage: number) => {
      advances.push({ id, fromStage });
      return { ok: true as const, value: options.advanceReturns ?? true };
    },
  } as unknown as IInvoiceRepository;

  const mailClient = {
    isEnabled: () => options.mailEnabled ?? true,
    sendReminder: async (to: string, _invoice: Invoice, daysOverdue: number, stage: number) => {
      if (options.sendThrows) throw new Error("smtp down");
      sends.push({ to, daysOverdue, stage });
    },
  } as unknown as InvoiceMailClient;

  return { service: new InvoiceDunningService(repo, logger, mailClient), sends, advances };
}

// ── schedule ───────────────────────────────────────────────────────────────────

test("the schedule escalates and has a final stage", () => {
  assert.deepEqual([...DUNNING_SCHEDULE], [7, 14, 30]);
  // Strictly increasing, otherwise a later stage could fire before an earlier one.
  for (let i = 1; i < DUNNING_SCHEDULE.length; i++) {
    assert.ok(DUNNING_SCHEDULE[i] > DUNNING_SCHEDULE[i - 1]);
  }
});

// ── run ────────────────────────────────────────────────────────────────────────

test("an invoice past the first offset gets reminder 1", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(7), dunningStage: 0 })]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 1, failed: 0 });
  assert.equal(h.sends.length, 1);
  assert.equal(h.sends[0].stage, 1);
  assert.equal(h.sends[0].daysOverdue, 7);
  assert.deepEqual(h.advances, [{ id: 1, fromStage: 0 }]);
});

test("an invoice one day short of the offset is left alone", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(6), dunningStage: 0 })]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 0, failed: 0 });
  assert.equal(h.sends.length, 0);
});

test("stage 1 waits for the second offset rather than resending immediately", async () => {
  // 10 days overdue: past the first offset (7) but not the second (14).
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(10), dunningStage: 1 })]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.equal(result.value.sent, 0);
  assert.equal(h.sends.length, 0);
});

test("stage 1 past the second offset gets reminder 2", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(14), dunningStage: 1 })]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.equal(result.value.sent, 1);
  assert.equal(h.sends[0].stage, 2);
  assert.deepEqual(h.advances, [{ id: 1, fromStage: 1 }]);
});

test("an invoice that exhausted the schedule is never mailed again", async () => {
  // Long overdue and already at the final stage — automation stops here by design.
  const h = harness([
    invoiceOf({ dueDate: dueDaysAgo(365), dunningStage: DUNNING_SCHEDULE.length }),
  ]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 0, failed: 0 });
  assert.equal(h.sends.length, 0);
});

test("an invoice with no buyer email is skipped without counting as a failure", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(30), buyerEmail: null })]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 0, failed: 0 });
});

test("a failed send leaves the stage untouched so the next run retries", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(7) })], { sendThrows: true });

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 0, failed: 1 });
  assert.equal(h.advances.length, 0, "the stage must not advance when the mail never went out");
});

test("a stage bump lost to a concurrent run is not counted as sent", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(7) })], { advanceReturns: false });

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 0, failed: 0 });
  assert.equal(h.sends.length, 1);
});

test("nothing is sent when the mail client is disabled", async () => {
  const h = harness([invoiceOf({ dueDate: dueDaysAgo(30) })], { mailEnabled: false });

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value, { sent: 0, failed: 0 });
  assert.equal(h.sends.length, 0);
});

test("each overdue invoice is processed independently", async () => {
  const h = harness([
    invoiceOf({ id: 1, dueDate: dueDaysAgo(7), dunningStage: 0 }),
    invoiceOf({ id: 2, dueDate: dueDaysAgo(30), dunningStage: 2 }),
    invoiceOf({ id: 3, dueDate: dueDaysAgo(6), dunningStage: 0 }),
  ]);

  const result = await h.service.run(NOW);

  assert.ok(result.ok);
  assert.equal(result.value.sent, 2);
  assert.deepEqual(h.advances, [{ id: 1, fromStage: 0 }, { id: 2, fromStage: 2 }]);
});

// ── listPending ────────────────────────────────────────────────────────────────

test("listPending omits invoices that already exhausted the schedule", async () => {
  const h = harness([
    invoiceOf({ id: 1, dunningStage: 0 }),
    invoiceOf({ id: 2, dunningStage: DUNNING_SCHEDULE.length }),
  ]);

  const result = await h.service.listPending(NOW);

  assert.ok(result.ok);
  assert.deepEqual(result.value.map((i) => i.id), [1]);
});
