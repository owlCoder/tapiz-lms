import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  billingAnalyticsContract, billingContractManifest, billingCostSummaryContract, billingCreateDraftContract, billingGetContract, billingIssueContract,
  billingListContract, billingMarkPaidContract, billingPdfContract, billingRegeneratePdfContract,
  billingUpdateDraftContract, billingUsageContract, billingUsageForecastContract, billingUsageOverviewContract, billingVoidContract,
} from "../../contracts/billing/billingContracts";
import { respond } from "../../contracts/respond";

export function createBillingRouter(invoiceService: IInvoiceService): Hono {
  const r = new Hono();

  mountContractRouter(r, billingContractManifest, {
    billingList: async (c, { query }) => {
      const result = await invoiceService.listInvoices(query);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingListContract, 200, result.value);
    },

    billingAnalytics: async (c, { query }) => {
      const result = await invoiceService.getBillingAnalytics(query.months ?? 12);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingAnalyticsContract, 200, result.value);
    },

    billingUsageOverview: async (c) => {
      const result = await invoiceService.getUsageOverview();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingUsageOverviewContract, 200, result.value);
    },

    billingUsage: async (c, { params }) => {
      const user = c.get("user");
      if (user.role === "faculty_manager") {
        const ownsBinding = params.boundType === "faculty" ? user.facultyId === params.boundId : user.universityId === params.boundId;
        if (!ownsBinding) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      }
      const result = await invoiceService.getUsageSnapshot(params.boundType, params.boundId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingUsageContract, 200, result.value);
    },

    billingUsageForecast: async (c, { params }) => {
      const user = c.get("user");
      if (user.role === "faculty_manager") {
        const ownsBinding = params.boundType === "faculty" ? user.facultyId === params.boundId : user.universityId === params.boundId;
        if (!ownsBinding) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      }
      const result = await invoiceService.getUsageForecast(params.boundType, params.boundId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingUsageForecastContract, 200, result.value);
    },

    billingCostSummary: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await invoiceService.getCostSummary(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingCostSummaryContract, 200, result.value);
    },

    billingCreateDraft: async (c, { body }) => {
      const result = await invoiceService.createDraft(body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingCreateDraftContract, 201, result.value);
    },

    billingGet: async (c, { params }) => {
      const result = await invoiceService.getInvoice(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingGetContract, 200, result.value);
    },

    billingUpdateDraft: async (c, { params, body }) => {
      const result = await invoiceService.updateDraft(params.id, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingUpdateDraftContract, 200, result.value);
    },

    billingIssue: async (c, { params }) => {
      const result = await invoiceService.issueInvoice(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingIssueContract, 200, result.value);
    },

    billingMarkPaid: async (c, { params, body }) => {
      const result = await invoiceService.markPaid(params.id, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingMarkPaidContract, 200, result.value);
    },

    billingVoid: async (c, { params, body }) => {
      const result = await invoiceService.voidInvoice(params.id, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingVoidContract, 200, result.value);
    },

    billingRegeneratePdf: async (c, { params }) => {
      const result = await invoiceService.regeneratePdf(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, billingRegeneratePdfContract, 200, result.value);
    },

    // Stream re-rendered PDF (nepromenljiv dokument — generiše se on-demand iz snapshot-a).
    // `contentType` from the service is always "application/pdf" in practice (set literally by
    // `InvoiceService.getPdfForDownload`); the contract's binary descriptor fixes the same value.
    billingPdf: async (c, { params }) => {
      const result = await invoiceService.getPdfForDownload(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const { body } = result.value;
      c.header("Content-Disposition", `attachment; filename="faktura-${params.id}.pdf"`);
      c.header("Cache-Control", "private, no-store");
      return respond(c, billingPdfContract, 200, body as unknown as BodyInit);
    },
  });

  return r;
}
