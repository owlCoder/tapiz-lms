import { test } from "node:test";
import assert from "node:assert/strict";

import type { IStorageAccountUsage, StorageAccountFigures } from "../src/Domain/ports/IStorageAccountUsage";
import type { StorageLimits } from "../src/Domain/dto/storage/storageDtos";
import { StorageRefusedError } from "../src/Domain/ports/fileStorageErrors";
import { MessageCode } from "../src/shared/errorCode";
import { Ok } from "../src/shared/result";

// The modules below reach the cache, whose config refuses to load without a secret.
process.env.JWT_SECRET ??= "test-secret";

const GIB = 1024 * 1024 * 1024;
const silent = { info() {}, warn() {}, error() {} };
const pdf = Buffer.from("%PDF-1.7 test");

/** A storage service over in-memory counts: what is stored, and the month's operations. */
async function storageWith(own: { bytes?: number; classAOps?: number; classBOps?: number }, account: StorageAccountFigures | null) {
  const { FileStorageService } = await import("../src/Application/services/storage/FileStorageService");
  const stored: string[] = [];
  const files = {
    objectExists: async () => Ok(false),
    addWithObject: async () => Ok(true),
  };
  const rules = { findFileTypePolicies: async () => Ok([]), findQuotas: async () => Ok([]), findLimits: async () => Ok(null) };
  const usage = {
    objectTotals: async () => Ok({ objects: 1, bytes: own.bytes ?? 0 }),
    operations: async () => Ok({ classAOps: own.classAOps ?? 0, classBOps: own.classBOps ?? 0 }),
    recordOperation: async () => Ok(undefined),
    writeAudit: async () => Ok(undefined),
  };
  const bucket = { put: async (key: string) => { stored.push(key); } };
  const provider: IStorageAccountUsage = { read: async () => account };
  const service = new FileStorageService(files as never, rules as never, usage as never, bucket as never, silent, provider);
  return { stored, upload: () => service.upload("a.pdf", "application/pdf", pdf, "lms/subject:1", "test") };
}

const figures = (over: Partial<StorageAccountFigures>): StorageAccountFigures =>
  ({ storedBytes: 0, classAOps: 0, classBOps: 0, readAt: new Date().toISOString(), ...over });

const refusedAs = (reason: string) => (error: unknown) => error instanceof StorageRefusedError && error.reason === reason;

test("the threshold is checked against the larger of the account's figure and our own count", async () => {
  // Another bucket of the account has used up the space.
  const other = await storageWith({ bytes: 1 }, figures({ storedBytes: 9 * GIB }));
  await assert.rejects(other.upload(), refusedAs("bucket_limit"));
  assert.deepEqual(other.stored, []);

  // Analytics lag behind: our own count is ahead of it.
  const lagging = await storageWith({ classAOps: 900_000 }, figures({ classAOps: 10 }));
  await assert.rejects(lagging.upload(), refusedAs("bucket_limit"));

  const busy = await storageWith({ classAOps: 10 }, figures({ classAOps: 900_000 }));
  await assert.rejects(busy.upload(), refusedAs("bucket_limit"));
});

test("without the account's figures our own count decides and the request goes on", async () => {
  const free = await storageWith({ bytes: 1, classAOps: 1 }, null);
  await free.upload();
  assert.equal(free.stored.length, 1);
  const full = await storageWith({ bytes: 10 * GIB }, null);
  await assert.rejects(full.upload(), refusedAs("bucket_limit"));
});

test("each refusal reaches the caller as its own code and status", async () => {
  const { MaterialAttachmentService } = await import("../src/Application/services/material/MaterialAttachmentService");
  const cases = [
    ["file_type", MessageCode.INVALID_FILE_TYPE, 400],
    ["scope_quota", MessageCode.STORAGE_QUOTA_EXCEEDED, 507],
    ["bucket_limit", MessageCode.STORAGE_LIMIT_REACHED, 507],
    ["read_limit", MessageCode.STORAGE_DOWNLOAD_LIMIT_REACHED, 503],
  ] as const;
  for (const [reason, code, status] of cases) {
    const refuse = async () => { throw new StorageRefusedError(reason, "test"); };
    const service = new MaterialAttachmentService(
      { findById: async () => Ok({ subject_id: 5 }), isOwner: async () => Ok(true) } as never,
      { findById: async () => Ok({ fileId: "f1", material_id: 2 }) } as never,
      { upload: refuse, getDownloadUrl: refuse } as never,
      silent,
      { resolveSubjectScope: async () => "lms/subject:5" } as never,
      { assertSubjectReadable: async () => Ok(undefined) } as never,
    );
    for (const result of [
      await service.upload(7, 2, "a.pdf", "application/pdf", pdf),
      await service.getDownloadUrl(9, { id: 7, role: "assistant" }),
    ]) {
      assert.ok(!result.ok);
      assert.equal(result.error.code, code);
      assert.equal(result.statusCode, status);
    }
  }
});

test("an archive that hits a limit says so instead of failing as a broken archive", async () => {
  const { Hono } = await import("hono");
  const { sendArchiveError } = await import("../src/presentation/routes/shared/sendArchiveError");
  const app = new Hono()
    .get("/limit", (c) => sendArchiveError(c, new StorageRefusedError("read_limit", "test")))
    .get("/other", (c) => sendArchiveError(c, new Error("zip")));
  const limit = await app.request("/limit");
  assert.equal(limit.status, 503);
  assert.equal((await limit.json() as { code: string }).code, MessageCode.STORAGE_DOWNLOAD_LIMIT_REACHED);
  assert.equal((await app.request("/other")).status, 500);
});

test("bucket limits can be lowered, never raised above the free plan or cleared", async () => {
  const { setStorageLimitsSchema } = await import("../src/presentation/schemas/storageAdmin/storageAdminSchemas");
  const { DEFAULT_STORAGE_LIMITS } = await import("../src/Application/services/storage/storageRules");
  assert.ok(setStorageLimitsSchema.safeParse(DEFAULT_STORAGE_LIMITS).success);
  assert.ok(setStorageLimitsSchema.safeParse({ storageBytesLimit: GIB, softThresholdPct: 50 }).success);
  for (const [field, maximum] of Object.entries(DEFAULT_STORAGE_LIMITS)) {
    for (const value of [maximum + 1, null, 0]) {
      assert.equal(setStorageLimitsSchema.safeParse({ [field]: value }).success, false, `${field} = ${value}`);
    }
  }
});

test("a saved row above the free plan is held to it", async () => {
  const { StorageAdminService } = await import("../src/Application/services/storage/StorageAdminService");
  const { DEFAULT_STORAGE_LIMITS } = await import("../src/Application/services/storage/storageRules");
  let saved: unknown;
  const rules = {
    findLimits: async () => Ok({
      storageBytesLimit: 100 * GIB, classAOpsLimit: 5, classBOpsLimit: 10 ** 9, softThresholdPct: 100,
      setBy: "x", updatedAt: new Date(),
    } satisfies StorageLimits),
    saveLimits: async (limits: Omit<StorageLimits, "updatedAt">) => {
      saved = limits;
      return Ok({ ...limits, updatedAt: new Date() });
    },
  };
  const service = new StorageAdminService(rules as never, { writeAudit: async () => Ok(undefined) } as never);
  await service.setLimits({ classBOpsLimit: 100 }, "admin:1");
  assert.deepEqual(saved, {
    ...DEFAULT_STORAGE_LIMITS, classAOpsLimit: 5, classBOpsLimit: 100, setBy: "admin:1",
  });
});

const TOKEN = "analytics-token-that-must-stay-private";

function analytics(respond: () => Response | Promise<Response>) {
  const requests: { url: string; init: RequestInit }[] = [];
  const logs: unknown[] = [];
  const ttls: number[] = [];
  const request = (async (url: unknown, init: unknown) => {
    requests.push({ url: String(url), init: init as RequestInit });
    return respond();
  }) as typeof fetch;
  const cached = (async (_key: string, ttl: number, load: () => Promise<unknown>) => {
    ttls.push(ttl);
    return load();
  }) as never;
  const logger = { info() {}, error() {}, warn: (...entry: unknown[]) => { logs.push(entry); } };
  return { requests, logs, ttls, logger, request, cached };
}

test("account figures add up every bucket and class the operations", async () => {
  const { CloudflareR2Usage } = await import("../src/Infrastructure/storage/CloudflareR2Usage");
  const operation = (actionType: string, requests: number, responseStatusCode = 200) =>
    ({ sum: { requests }, dimensions: { actionType, responseStatusCode } });
  const sample = (bucketName: string, datetime: string, payloadSize: number) =>
    ({ max: { payloadSize }, dimensions: { bucketName, datetime } });
  const fake = analytics(() => Response.json({
    data: { viewer: { accounts: [{
      operations: [
        operation("PutObject", 3), operation("ListObjectsV2", 2), operation("GetObject", 7),
        operation("HeadObject", 1), operation("DeleteObject", 50), operation("GetObject", 90, 403),
      ],
      standard: [
        sample("lms", "2026-12-02T00:00:00Z", 300), sample("lms", "2026-12-01T00:00:00Z", 900),
        sample("other", "2026-12-01T00:00:00Z", 40),
      ],
      infrequent: [sample("other", "2026-12-01T00:00:00Z", 2)],
    }] } },
  }));
  const figuresRead = await new CloudflareR2Usage("account-1", TOKEN, fake.logger, fake.request, fake.cached).read();

  assert.equal(figuresRead?.storedBytes, 342, "the latest sample of each bucket");
  assert.equal(figuresRead?.classAOps, 5);
  assert.equal(figuresRead?.classBOps, 8);
  assert.deepEqual(fake.ttls, [600]);
  const [{ url, init }] = fake.requests;
  assert.equal(url, "https://api.cloudflare.com/client/v4/graphql");
  assert.equal((init.headers as Record<string, string>).authorization, `Bearer ${TOKEN}`);
  assert.doesNotMatch(String(init.body), /bucketName: \$/, "no bucket filter");
  assert.ok(init.signal, "the call has a timeout");
});

test("an unreachable or refusing Cloudflare gives no figures and never logs the token", async () => {
  const { CloudflareR2Usage } = await import("../src/Infrastructure/storage/CloudflareR2Usage");
  for (const respond of [
    () => new Response("no", { status: 403 }),
    () => Response.json({ data: null, errors: [{ message: "not allowed" }] }),
    () => Promise.reject(new TypeError(`Bearer ${TOKEN} is an invalid header value`)),
  ]) {
    const fake = analytics(respond);
    assert.equal(await new CloudflareR2Usage("account-1", TOKEN, fake.logger, fake.request, fake.cached).read(), null);
    assert.equal(fake.logs.length, 1);
    assert.doesNotMatch(JSON.stringify(fake.logs), new RegExp(TOKEN));
  }
});

test("account figures are set up only with both variables", async () => {
  const { accountAnalyticsConfig } = await import("../src/shared/fileStorage");
  assert.equal(accountAnalyticsConfig({}), null);
  assert.equal(accountAnalyticsConfig({ CLOUDFLARE_ACCOUNT_ID: "a" }), null);
  assert.equal(accountAnalyticsConfig({ CLOUDFLARE_ANALYTICS_TOKEN: "t" }), null);
  assert.deepEqual(accountAnalyticsConfig({ CLOUDFLARE_ACCOUNT_ID: " a ", CLOUDFLARE_ANALYTICS_TOKEN: "t\n" }), { accountId: "a", token: "t" });
});
