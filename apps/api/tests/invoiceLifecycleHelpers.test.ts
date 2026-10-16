import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import type { Invoice, InvoiceWithLines } from "../src/Domain/models/Invoice";
import type { IInvoiceRepository } from "../src/Domain/repositories/billing/IInvoiceRepository";
import type { ILicenseService } from "../src/Domain/services/license/ILicenseService";
import type { CreateInvoiceDraftDto } from "../src/Domain/dto/billing/invoiceDtos";
import { InvoiceLicenseActivator } from "../src/Application/services/billing/InvoiceLicenseActivator";
import { buildCreditNoteData, computeDraftData } from "../src/Application/services/billing/invoiceDraftData";

const NOW = new Date("2026-10-16T09:00:00.000Z");

function invoiceOf(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 7, number: "2026-000017", status: "issued", licenseId: null,
    boundType: "faculty", boundId: 3, plan: "campus", durationDays: 365,
    buyerName: "FTN", buyerLegalName: "Fakultet tehničkih nauka", buyerAddress: "Trg 6", buyerCity: "Novi Sad",
    buyerCountry: "Serbia", buyerPib: "100", buyerVatId: null, buyerRegistrationNo: null, buyerEmail: "kupac@example.com",
    sellerSnapshot: null, currency: "RSD", subtotalMinor: 100_000, vatRateBps: 2000, vatMinor: 20_000, totalMinor: 120_000,
    issueDate: null, supplyDate: null, dueDate: null, pdfStorageKey: null, paidAt: null, paymentRef: null,
    voidReason: null, voidedAt: null, creditNoteOfId: null, dunningStage: 0, dunningLastSentAt: null,
    notes: null, issuedBy: null, createdAt: NOW, updatedAt: NOW,
    ...overrides,
  };
}

type Calls = { issued: number; activated: number; linked: number[] };

function activatorWith(opts: { issueOk?: boolean; activateOk?: boolean; existingKey?: string }) {
  const calls: Calls = { issued: 0, activated: 0, linked: [] };
  const repo = { setLicenseId: async (_id: number, licenseId: number) => { calls.linked.push(licenseId); return { ok: true, value: undefined }; } } as unknown as IInvoiceRepository;
  const licenses = {
    getLicense: async () => opts.existingKey ? { ok: true, value: { key: opts.existingKey } } : { ok: false, error: "missing", statusCode: 404 },
    issueLicense: async () => {
      calls.issued++;
      return opts.issueOk === false ? { ok: false, error: "plan limit", statusCode: 400 } : { ok: true, value: { license: { id: 42, key: "NEW-KEY" } } };
    },
    activateLicense: async () => {
      calls.activated++;
      return opts.activateOk === false ? { ok: false, error: { message: "already bound" }, statusCode: 409 } : { ok: true, value: {} };
    },
  } as unknown as ILicenseService;
  return { activator: new InvoiceLicenseActivator(repo, licenses), calls };
}

test("unbound invoice skips license activation", async () => {
  const { activator, calls } = activatorWith({});
  const out = await activator.applyForPaidInvoice(invoiceOf({ boundType: null, boundId: null }), 1);
  assert.equal(out.licenseResult, "skipped");
  assert.equal(calls.issued + calls.activated, 0);
});

test("paid invoice without a license issues, links and activates one", async () => {
  const { activator, calls } = activatorWith({});
  const out = await activator.applyForPaidInvoice(invoiceOf(), 1);
  assert.equal(out.licenseResult, "applied");
  assert.deepEqual(calls.linked, [42]);
  assert.equal(calls.activated, 1);
  assert.match(out.message, /NEW-KEY/);
});

test("renewal reuses the existing license key", async () => {
  const { activator, calls } = activatorWith({ existingKey: "OLD-KEY" });
  const out = await activator.applyForPaidInvoice(invoiceOf({ licenseId: 5 }), 1);
  assert.equal(out.licenseResult, "applied");
  assert.equal(calls.issued, 0);
  assert.match(out.message, /OLD-KEY/);
});

test("issue and activation failures are reported as failed with the reason", async () => {
  const issueFail = await activatorWith({ issueOk: false }).activator.applyForPaidInvoice(invoiceOf(), 1);
  assert.equal(issueFail.licenseResult, "failed");
  assert.match(issueFail.message, /plan limit/);

  const activateFail = await activatorWith({ activateOk: false }).activator.applyForPaidInvoice(invoiceOf(), 1);
  assert.equal(activateFail.licenseResult, "failed");
  assert.match(activateFail.message, /already bound/);
});

test("draft totals and credit note negation stay consistent", () => {
  const input = { boundType: "faculty", boundId: 3, plan: "campus", lines: [], buyerLegalName: "FTN" } as unknown as CreateInvoiceDraftDto;
  const draft = computeDraftData(input, [{ description: "Licenca", quantity: 2, unitPriceMinor: 50_000 }], 9);
  assert.equal(draft.subtotalMinor, 100_000);
  assert.equal(draft.vatMinor, 20_000);
  assert.equal(draft.totalMinor, 120_000);
  assert.equal(draft.buyerName, "FTN");

  const original: InvoiceWithLines = {
    ...invoiceOf(),
    lines: draft.lines.map((l, i) => ({ id: i + 1, invoiceId: 7, position: i, ...l })),
  } as unknown as InvoiceWithLines;
  const credit = buildCreditNoteData(original, "greška", 9, {} as never);
  assert.equal(credit.totalMinor, -120_000);
  assert.equal(credit.creditNoteOfId, 7);
  assert.equal(credit.lines[0].lineTotalMinor, -draft.lines[0].lineTotalMinor);
});
