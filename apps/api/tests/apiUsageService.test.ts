import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiUsageService } from "../src/Application/services/apiUsage/ApiUsageService";
import type { IApiUsageCounterStore } from "../src/Infrastructure/cache/apiUsageCounters";
import type { IApiUsageRepository } from "../src/Domain/repositories/apiUsage/IApiUsageRepository";
import { Ok } from "../src/shared/result";

function counter(calls: { count: number }): IApiUsageCounterStore {
  return {
    increment: async () => { calls.count += 1; },
    readBucket: async () => [],
    deleteBucket: async () => undefined,
    acquireFlushLock: async () => "lock",
    releaseFlushLock: async () => undefined,
  };
}

test("record aggregates through the counter store and does not call the repository", async () => {
  const calls = { count: 0 };
  const repo = { upsertHourly: async () => { throw new Error("no per-request database write"); } } as unknown as IApiUsageRepository;
  const service = new ApiUsageService(repo, counter(calls));
  const result = await service.record({ apiKeyId: 3, universityId: 1, facultyId: null, bucketStart: new Date(), operationId: ["integration", "Students"].join(""), statusClass: "2xx", requestCount: 1, latencySumMs: 12.7, latencyMaxMs: 12.7 });
  assert.equal(result.ok, true);
  assert.equal(calls.count, 1);
});

test("quota validation remains soft and only stores metadata", async () => {
  let saved: unknown;
  const repo = {
    getApiKeyBinding: async () => Ok({ id: 4, universityId: null, facultyId: 9, revokedAt: null }),
    upsertQuota: async (...args: unknown[]) => { saved = args; return Ok({ apiKeyId: 4, monthlyRequestBudget: 100, warningThresholds: [75, 100], enabled: true, createdBy: 2, createdAt: new Date(), updatedAt: new Date() }); },
  } as unknown as IApiUsageRepository;
  const service = new ApiUsageService(repo, counter({ count: 0 }));
  const result = await service.setQuota({ apiKeyId: 4, budget: 100, thresholds: [100, 75], enabled: true, actorId: 2, scope: { facultyId: 9 } });
  assert.equal(result.ok, true);
  assert.deepEqual(saved, [4, 100, [75, 100], true, 2]);
});
