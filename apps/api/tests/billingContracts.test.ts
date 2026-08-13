import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IInvoiceService } from "../src/Domain/services/billing/IInvoiceService";
import type { Invoice, InvoiceWithLines } from "../src/Domain/models/Invoice";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(invoiceService: Partial<IInvoiceService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createBillingRouter } = await import("../src/presentation/routes/billing/billingRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/admin/billing", createBillingRouter(invoiceService as IInvoiceService));
  return app;
}

const superAdminToken = (sub = 1) => signToken({ sub, email: "admin@example.com", role: "super_admin" });
const facultyManagerToken = (sub = 2) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId: 3 });

const sampleInvoice: Invoice = {
  id: 7,
  number: "2026-0007",
  status: "issued",
  licenseId: null,
  boundType: "faculty",
  boundId: 3,
  plan: "pro",
  durationDays: 365,
  buyerName: "Fakultet",
  buyerLegalName: "Fakultet d.o.o.",
  buyerAddress: "Adresa 1",
  buyerCity: "Beograd",
  buyerCountry: "Serbia",
  buyerPib: "123456789",
  buyerVatId: null,
  buyerRegistrationNo: null,
  buyerEmail: "fakultet@example.com",
  sellerSnapshot: null,
  currency: "RSD",
  subtotalMinor: 100000,
  vatRateBps: 2000,
  vatMinor: 20000,
  totalMinor: 120000,
  issueDate: "2026-06-01",
  supplyDate: "2026-06-01",
  dueDate: "2026-06-16",
  pdfStorageKey: null,
  paidAt: null,
  paymentRef: null,
  voidReason: null,
  voidedAt: null,
  creditNoteOfId: null,
  notes: null,
  issuedBy: 1,
  createdAt: new Date("2026-06-01T00:00:00.000Z"),
  updatedAt: new Date("2026-06-01T00:00:00.000Z"),
};

const sampleInvoiceWithLines: InvoiceWithLines = {
  ...sampleInvoice,
  lines: [
    {
      id: 1,
      invoiceId: 7,
      description: "Pro plan",
      quantity: 1,
      unitPriceMinor: 100000,
      lineSubtotalMinor: 100000,
      vatRateBps: 2000,
      lineVatMinor: 20000,
      lineTotalMinor: 120000,
      sortOrder: 0,
    },
  ],
};

const sampleAnalytics = {
  currency: "RSD",
  months: [
    { month: "2026-05", paidTotalMinor: 500000, paidCount: 2, issuedTotalMinor: 600000, issuedCount: 3 },
    { month: "2026-06", paidTotalMinor: 700000, paidCount: 3, issuedTotalMinor: 700000, issuedCount: 3 },
  ],
  byPlan: [{ plan: "pro", paidTotalMinor: 700000, paidCount: 3 }],
  byBoundType: [{ boundType: "faculty" as const, paidTotalMinor: 700000, paidCount: 3 }],
  kpis: {
    currentMonthPaidMinor: 700000,
    previousMonthPaidMinor: 500000,
    momGrowthBps: 4000,
    ytdPaidTotalMinor: 1200000,
    ytdPaidCount: 5,
    outstandingTotalMinor: 120000,
    outstandingCount: 1,
    overdueTotalMinor: 0,
    allTimePaidTotalMinor: 5000000,
  },
  recentPaid: [
    {
      id: 9, number: "2026-0009", buyerName: "Fakultet", plan: "pro",
      boundType: "faculty" as const, totalMinor: 120000, currency: "RSD", paidAt: "2026-06-20T00:00:00.000Z",
    },
  ],
};

const draftPayload = {
  boundType: "faculty" as const,
  boundId: 3,
  plan: "pro" as const,
  lines: [{ description: "Pro plan", quantity: 1, unitPriceMinor: 100000 }],
};

test("billingList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listInvoices: async () => ({ ok: true, value: [sampleInvoice] }) });

  const res = await app.request("/admin/billing");

  assert.equal(res.status, 401);
});

test("billingList: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ listInvoices: async () => ({ ok: true, value: [sampleInvoice] }) });

  const res = await app.request("/admin/billing", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});

test("billingList: a super_admin gets a schema-valid invoice array as 200", async () => {
  let receivedQuery: unknown;
  const app = await buildApp({
    listInvoices: async (query) => {
      receivedQuery = query;
      return { ok: true, value: [sampleInvoice] };
    },
  });

  const res = await app.request("/admin/billing?status=issued&year=2026", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Invoice[];
  assert.equal(body.length, 1);
  assert.equal(body[0]?.totalMinor, 120000);
  assert.deepEqual(receivedQuery, { status: "issued", year: 2026 });
});

test("billingList: an invalid response shape (non-integer totalMinor) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    listInvoices: async () => ({ ok: true, value: [{ ...sampleInvoice, totalMinor: 1.5 }] }),
  });

  const res = await app.request("/admin/billing", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 500);
});

test("billingCreateDraft: a super_admin creates a draft, gets 201", async () => {
  let received: unknown;
  const app = await buildApp({
    createDraft: async (input, actorId) => {
      received = { input, actorId };
      return { ok: true, value: { invoice: sampleInvoice, message: "Nacrt fakture je kreiran" } };
    },
  });

  const res = await app.request("/admin/billing", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken(9)}`, "content-type": "application/json" },
    body: JSON.stringify(draftPayload),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { message: string; invoice: Invoice };
  assert.equal(body.message, "Nacrt fakture je kreiran");
  assert.equal(body.invoice.id, 7);
  assert.deepEqual(received, { input: draftPayload, actorId: 9 });
});

test("billingCreateDraft: an empty lines array is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({
    createDraft: async () => ({ ok: true, value: { invoice: sampleInvoice, message: "ok" } }),
  });

  const res = await app.request("/admin/billing", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ ...draftPayload, lines: [] }),
  });

  assert.equal(res.status, 400);
});

test("billingGet: a missing invoice surfaces INVOICE_NOT_FOUND as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getInvoice: async () => ErrCode(MessageCode.INVOICE_NOT_FOUND) });

  const res = await app.request("/admin/billing/999", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "INVOICE_NOT_FOUND");
});

test("billingGet: a super_admin gets a schema-valid invoice with lines as 200", async () => {
  const app = await buildApp({ getInvoice: async () => ({ ok: true, value: sampleInvoiceWithLines }) });

  const res = await app.request("/admin/billing/7", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as InvoiceWithLines;
  assert.equal(body.lines.length, 1);
  assert.equal(body.lines[0]?.lineTotalMinor, 120000);
});

test("billingGet: a non-numeric id path param is rejected with 400", async () => {
  const app = await buildApp({ getInvoice: async () => ({ ok: true, value: sampleInvoiceWithLines }) });

  const res = await app.request("/admin/billing/not-a-number", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 400);
});

test("billingUpdateDraft: a non-draft invoice surfaces INVOICE_NOT_DRAFT as 409", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ updateDraft: async () => ErrCode(MessageCode.INVOICE_NOT_DRAFT) });

  const res = await app.request("/admin/billing/7", {
    method: "PUT",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify(draftPayload),
  });

  assert.equal(res.status, 409);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "INVOICE_NOT_DRAFT");
});

test("billingIssue: issuing a draft returns the action result as 200", async () => {
  const app = await buildApp({
    issueInvoice: async () => ({ ok: true, value: { invoice: sampleInvoice, message: "Faktura 2026-0007 je izdata" } }),
  });

  const res = await app.request("/admin/billing/7/issue", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Faktura 2026-0007 je izdata");
});

test("billingIssue: missing buyer tax fields surfaces INVOICE_BUYER_TAX_FIELDS_REQUIRED as 400", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ issueInvoice: async () => ErrCode(MessageCode.INVOICE_BUYER_TAX_FIELDS_REQUIRED) });

  const res = await app.request("/admin/billing/7/issue", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 400);
});

test("billingMarkPaid: marking an issued invoice paid activates a license, returns licenseResult as 200", async () => {
  let received: unknown;
  const app = await buildApp({
    markPaid: async (id, input, actorId) => {
      received = { id, input, actorId };
      return {
        ok: true,
        value: {
          invoice: { ...sampleInvoice, status: "paid", paymentRef: "REF-1" },
          message: "Faktura plaćena; licenca ABC123 je aktivirana za instituciju",
          licenseResult: "applied",
        },
      };
    },
  });

  const res = await app.request("/admin/billing/7/mark-paid", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken(4)}`, "content-type": "application/json" },
    body: JSON.stringify({ paymentRef: "REF-1" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { licenseResult: string; invoice: Invoice };
  assert.equal(body.licenseResult, "applied");
  assert.equal(body.invoice.status, "paid");
  assert.deepEqual(received, { id: 7, input: { paymentRef: "REF-1" }, actorId: 4 });
});

test("billingMarkPaid: an already-paid invoice surfaces INVOICE_ALREADY_PAID as 409", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ markPaid: async () => ErrCode(MessageCode.INVOICE_ALREADY_PAID) });

  const res = await app.request("/admin/billing/7/mark-paid", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ paymentRef: "REF-1" }),
  });

  assert.equal(res.status, 409);
});

test("billingMarkPaid: a blank paymentRef is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({
    markPaid: async () => ({ ok: true, value: { invoice: sampleInvoice, message: "ok", licenseResult: null } }),
  });

  const res = await app.request("/admin/billing/7/mark-paid", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ paymentRef: "" }),
  });

  assert.equal(res.status, 400);
});

test("billingVoid: voiding an issued invoice returns the credit-note message as 200", async () => {
  const app = await buildApp({
    voidInvoice: async () => ({
      ok: true,
      value: { invoice: { ...sampleInvoice, status: "void" }, message: "Izdato knjižno odobrenje 2026-0008" },
    }),
  });

  const res = await app.request("/admin/billing/7/void", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ reason: "Greška u iznosu" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string; invoice: Invoice };
  assert.equal(body.invoice.status, "void");
  assert.equal(body.message, "Izdato knjižno odobrenje 2026-0008");
});

test("billingVoid: a blank reason is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({
    voidInvoice: async () => ({ ok: true, value: { invoice: sampleInvoice, message: "ok" } }),
  });

  const res = await app.request("/admin/billing/7/void", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ reason: "" }),
  });

  assert.equal(res.status, 400);
});

test("billingRegeneratePdf: re-sends the invoice mail and returns the bare invoice as 200", async () => {
  const app = await buildApp({ regeneratePdf: async () => ({ ok: true, value: sampleInvoice }) });

  const res = await app.request("/admin/billing/7/regenerate-pdf", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Invoice;
  assert.equal(body.id, 7);
});

test("billingRegeneratePdf: a draft invoice surfaces INVOICE_NOT_DRAFT as 409", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ regeneratePdf: async () => ErrCode(MessageCode.INVOICE_NOT_DRAFT) });

  const res = await app.request("/admin/billing/7/regenerate-pdf", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 409);
});

test("billingPdf: streams the PDF bytes with Content-Type/Content-Disposition headers as 200", async () => {
  const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // "%PDF"
  const app = await buildApp({
    getPdfForDownload: async () => ({
      ok: true,
      value: { body: pdfBytes, contentType: "application/pdf", contentDisposition: null, contentLength: "4" },
    }),
  });

  const res = await app.request("/admin/billing/7/pdf", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/pdf");
  assert.equal(res.headers.get("content-disposition"), 'attachment; filename="faktura-7.pdf"');
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  const buf = new Uint8Array(await res.arrayBuffer());
  assert.deepEqual(Array.from(buf), Array.from(pdfBytes));
});

test("billingPdf: a missing PDF render surfaces INVOICE_PDF_NOT_AVAILABLE as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getPdfForDownload: async () => ErrCode(MessageCode.INVOICE_PDF_NOT_AVAILABLE) });

  const res = await app.request("/admin/billing/7/pdf", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "INVOICE_PDF_NOT_AVAILABLE");
});

test("billingPdf: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getPdfForDownload: async () => ({
      ok: true,
      value: { body: new Uint8Array(), contentType: "application/pdf", contentDisposition: null, contentLength: "0" },
    }),
  });

  const res = await app.request("/admin/billing/7/pdf");

  assert.equal(res.status, 401);
});

test("billingContractManifest: 11 of 14 routes are super_admin-only (billingUsage/billingUsageForecast also allow faculty_manager, billingCostSummary is faculty_manager-only); billingPdf/billingUsageOverview/billingCostSummary stay typescript-only", async () => {
  const { billingContractManifest } = await import("../src/presentation/contracts/billing/billingContracts");

  assert.equal(billingContractManifest.routes.length, 14);
  const typescriptOnly = new Set(["billingPdf", "billingUsageOverview", "billingCostSummary"]);
  const facultyManagerAllowed = new Set(["billingUsage", "billingUsageForecast"]);
  // The FM cost dashboard resolves the caller's own faculty from `user.facultyId`, so it is
  // scoped to faculty_manager alone rather than sharing the super_admin-inclusive usage security.
  const facultyManagerOnly = new Set(["billingCostSummary"]);
  for (const route of billingContractManifest.routes) {
    if (facultyManagerOnly.has(route.operationId)) {
      assert.deepEqual(route.security, { type: "bearer", roles: ["faculty_manager"] });
    } else if (facultyManagerAllowed.has(route.operationId)) {
      assert.deepEqual(route.security, { type: "bearer", roles: ["faculty_manager", "super_admin"] });
    } else {
      assert.deepEqual(route.security, { type: "bearer", roles: ["super_admin"] });
    }
    if (typescriptOnly.has(route.operationId)) {
      assert.deepEqual(route.clientTargets, ["typescript"]);
    } else {
      assert.deepEqual(route.clientTargets, ["typescript", "android"]);
    }
  }
});

test("billingAnalytics: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getBillingAnalytics: async () => ({ ok: true, value: sampleAnalytics }) });

  const res = await app.request("/admin/billing/analytics");

  assert.equal(res.status, 401);
});

test("billingAnalytics: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ getBillingAnalytics: async () => ({ ok: true, value: sampleAnalytics }) });

  const res = await app.request("/admin/billing/analytics", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});

test("billingAnalytics: a super_admin gets a schema-valid analytics payload as 200, defaulting months to 12", async () => {
  let receivedMonths: number | undefined;
  const app = await buildApp({
    getBillingAnalytics: async (months) => {
      receivedMonths = months;
      return { ok: true, value: sampleAnalytics };
    },
  });

  const res = await app.request("/admin/billing/analytics", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedMonths, 12);
  const body = await res.json();
  assert.deepEqual(body, sampleAnalytics);
});

test("billingAnalytics: honors an explicit ?months= query override", async () => {
  let receivedMonths: number | undefined;
  const app = await buildApp({
    getBillingAnalytics: async (months) => {
      receivedMonths = months;
      return { ok: true, value: sampleAnalytics };
    },
  });

  const res = await app.request("/admin/billing/analytics?months=6", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedMonths, 6);
});

test("billingAnalytics: /analytics is not swallowed by the /:id route (route array order wins)", async () => {
  let getInvoiceCalled = false;
  const app = await buildApp({
    getBillingAnalytics: async () => ({ ok: true, value: sampleAnalytics }),
    getInvoice: async () => {
      getInvoiceCalled = true;
      return { ok: true, value: sampleInvoiceWithLines };
    },
  });

  const res = await app.request("/admin/billing/analytics", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(getInvoiceCalled, false);
});
