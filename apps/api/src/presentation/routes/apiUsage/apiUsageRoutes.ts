import { Hono } from "hono";
import { timingSafeEqual } from "crypto";
import type { IApiUsageService } from "../../../Domain/services/apiUsage/IApiUsageService";
import { MessageCode } from "../../../shared/errorCode";
import { structuredError } from "../../../shared/result";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  apiUsageAlertAcknowledgeContract,
  apiUsageAlertsContract,
  apiUsageApiKeyDetailsContract,
  apiUsageContractManifest,
  apiUsageQuotaUpdateContract,
  apiUsageSeriesContract,
  apiUsageSummaryContract,
} from "../../contracts/apiUsage/apiUsageContracts";

const MAX_RANGE_MS = 366 * 24 * 60 * 60 * 1000;

function isAuthorizedCron(c: import("hono").Context): boolean {
  const secret = process.env.CRON_SECRET;
  const provided = Buffer.from(c.req.header("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  return Boolean(secret) && provided.length === expected.length && timingSafeEqual(provided, expected);
}

function scopeForUser(user: { role: string; universityId?: number | null; facultyId?: number | null }, query: { universityId?: number; facultyId?: number }) {
  if (user.role === "faculty_manager") return { facultyId: user.facultyId ?? -1 };
  return { universityId: query.universityId, facultyId: query.facultyId };
}

function filterFromQuery(
  user: { role: string; universityId?: number | null; facultyId?: number | null },
  query: { from?: string; to?: string; apiKeyId?: number; universityId?: number; facultyId?: number; operationId?: string; statusClass?: "2xx" | "3xx" | "4xx" | "5xx" },
) {
  const to = query.to ? new Date(query.to) : new Date();
  const from = query.from ? new Date(query.from) : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from >= to || to.getTime() - from.getTime() > MAX_RANGE_MS) return null;
  return { ...scopeForUser(user, query), apiKeyId: query.apiKeyId, from, to, operationId: query.operationId, statusClass: query.statusClass };
}

export function createApiUsageRouter(apiUsageService: IApiUsageService): Hono {
  const r = new Hono();

  mountContractRouter(r, apiUsageContractManifest, {
    apiUsageSummary: async (c, { query }) => {
      const filter = filterFromQuery(c.get("user"), query);
      if (!filter) return sendError(c, structuredError(MessageCode.INVALID_REQUEST), 400);
      const result = await apiUsageService.getSummary(filter);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiUsageSummaryContract, 200, result.value);
    },

    apiUsageSeries: async (c, { query }) => {
      const filter = filterFromQuery(c.get("user"), query);
      if (!filter) return sendError(c, structuredError(MessageCode.INVALID_REQUEST), 400);
      const result = await apiUsageService.getSeries(filter);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiUsageSeriesContract, 200, result.value);
    },

    apiUsageApiKeyDetails: async (c, { params, query }) => {
      const filter = filterFromQuery(c.get("user"), query);
      if (!filter) return sendError(c, structuredError(MessageCode.INVALID_REQUEST), 400);
      const { apiKeyId: _ignored, ...range } = filter;
      const result = await apiUsageService.getApiKeyDetails(params.id, range);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiUsageApiKeyDetailsContract, 200, result.value);
    },

    apiUsageQuotaUpdate: async (c, { params, body }) => {
      const user = c.get("user");
      const scope = scopeForUser(user, {});
      const result = await apiUsageService.setQuota({
        apiKeyId: params.id,
        budget: body.monthlyRequestBudget,
        thresholds: body.warningThresholds,
        enabled: body.enabled,
        actorId: user.sub,
        scope,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiUsageQuotaUpdateContract, 200, result.value);
    },

    apiUsageAlerts: async (c, { query }) => {
      const user = c.get("user");
      const result = await apiUsageService.listAlerts(scopeForUser(user, {}), query.apiKeyId, query.includeAcknowledged);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiUsageAlertsContract, 200, result.value);
    },

    apiUsageAlertAcknowledge: async (c, { params }) => {
      const user = c.get("user");
      const result = await apiUsageService.acknowledgeAlert(params.id, scopeForUser(user, {}), user.sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.API_KEY_NOT_FOUND), 404);
      return respond(c, apiUsageAlertAcknowledgeContract, 200, result.value);
    },
  });

  // External cron invokes this endpoint. It is intentionally soft: a failed flush is reported,
  // but never affects integration request handling and never blocks API-key traffic.
  r.post("/flush", async (c) => {
    if (!isAuthorizedCron(c)) return c.json({ error: "Unauthorized" }, 401);
    const result = await apiUsageService.flushCompletedHour();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ bucketStart: result.value.bucketStart.toISOString(), buckets: result.value.buckets, alertsCreated: result.value.alertsCreated });
  });

  return r;
}
