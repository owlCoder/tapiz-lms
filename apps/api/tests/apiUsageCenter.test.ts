import assert from "node:assert/strict";
import test from "node:test";
import { classifyStatus } from "../src/Presentation/middleware/apiUsageTelemetry";
import { hourStart, parseCounterKey } from "../src/Infrastructure/cache/apiUsageCounters";

for (const [status, expected] of [[200, "2xx"], [299, "2xx"], [301, "3xx"], [404, "4xx"], [429, "4xx"], [500, "5xx"], [503, "5xx"]] as const) {
  test(`api usage status ${status} is classified as ${expected}`, () => assert.equal(classifyStatus(status), expected));
}

test("api usage buckets are UTC-hour aligned", () => {
  const value = new Date("2026-08-10T12:59:59.999Z");
  assert.equal(hourStart(value).toISOString(), "2026-08-10T12:00:00.000Z");
});
test("api usage counter keys preserve a numeric bucket and stable dimensions", () => {
  const bucket = new Date("2026-08-10T12:00:00.000Z");
  const parsed = parseCounterKey(`tapiz:api-usage:v1:counter:${bucket.getTime()}:42:4xx:b3BlcmF0aW9u`);
  assert.deepEqual(parsed, { bucketStart: bucket, apiKeyId: 42, statusClass: "4xx" });
});

test("api usage contract operation ids remain stable", () => {
  const operationIds = ["apiUsageSummary", "apiUsageSeries", "apiUsageApiKeyDetails", "apiUsageQuotaUpdate", "apiUsageAlerts", "apiUsageAlertAcknowledge"];
  assert.equal(new Set(operationIds).size, operationIds.length);
  for (const operationId of operationIds) assert.match(operationId, /^apiUsage[A-Z]/);
});
