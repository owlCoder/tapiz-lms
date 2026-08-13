import { createMiddleware } from "hono/factory";
import type { ApiKeyContext } from "../../Domain/dto/apiKey/ApiKeyContext";
import type { ApiUsageStatusClass } from "../../Domain/models/ApiUsage";
import type { IApiUsageService } from "../../Domain/services/apiUsage/IApiUsageService";

/**
 * Per-route adapter for the machine-to-machine surface. The integration contract router owns
 * the stable operationId, so callers attach this middleware with that literal operationId to
 * each `/integrations/v1` route. It records only status class and latency; no URL, body, query,
 * authorization value, or user data is ever passed to the usage service.
 */
export const createApiUsageTelemetry = (operationId: string, service: IApiUsageService) => createMiddleware(async (c, next) => {
  const startedAt = performance.now();
  try {
    await next();
  } finally {
    const context = c.get("apiKeyContext") as ApiKeyContext | undefined;
    if (!context) return;
    const elapsedMs = Math.max(0, Math.round(performance.now() - startedAt));
    const statusClass = classifyStatus(c.res.status);
    void service.record({
      apiKeyId: context.apiKeyId,
      universityId: context.universityId,
      facultyId: context.facultyId,
      bucketStart: new Date(),
      operationId,
      statusClass,
      requestCount: 1,
      latencySumMs: elapsedMs,
      latencyMaxMs: elapsedMs,
    });
  }
});

export function classifyStatus(status: number): ApiUsageStatusClass {
  if (status >= 200 && status < 300) return "2xx";
  if (status >= 300 && status < 400) return "3xx";
  if (status >= 400 && status < 500) return "4xx";
  return "5xx";
}
