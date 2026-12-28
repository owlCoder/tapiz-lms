import { z } from "zod";
import type { ILogger } from "../../Domain/ports/ILogger";
import type { IStorageAccountUsage, StorageAccountFigures } from "../../Domain/ports/IStorageAccountUsage";
import { cacheKey } from "../../shared/cacheKey";
import { getOrSet } from "../cache/cacheHelper";

const ENDPOINT = "https://api.cloudflare.com/client/v4/graphql";
const CACHE_SECONDS = 10 * 60;
const TIMEOUT_MS = 3_000;
/** Storage is reported as samples; the latest one of each bucket within this window counts. */
const STORAGE_SAMPLE_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;
const ROW_LIMIT = 10_000;

// https://developers.cloudflare.com/r2/pricing/#class-a-operations
// Deletes and aborted uploads are free.
const CLASS_A = new Set([
  "listbuckets", "putbucket", "listobjects", "listobjectsv1", "listobjectsv2", "putobject", "copyobject",
  "completemultipartupload", "createmultipartupload", "lifecyclestoragetiertransition", "listmultipartuploads",
  "uploadpart", "uploadpartcopy", "listparts", "putbucketencryption", "putbucketcors",
  "putbucketlifecycleconfiguration",
]);
const CLASS_B = new Set([
  "headbucket", "headobject", "getobject", "usagesummary", "getbucketencryption", "getbucketlocation",
  "getbucketcors", "getbucketlifecycleconfiguration",
]);

// No bucket filter anywhere: the free plan belongs to the account.
const QUERY = `query TapizR2Usage($accountTag: string!, $monthStart: Time!, $recentFrom: Time!, $to: Time!) {
  viewer { accounts(filter: {accountTag: $accountTag}) {
    operations: r2OperationsAdaptiveGroups(limit: ${ROW_LIMIT}, filter: {datetime_geq: $monthStart, datetime_lt: $to}) {
      sum { requests }
      dimensions { actionType responseStatusCode }
    }
    standard: r2StorageAdaptiveGroups(limit: ${ROW_LIMIT}, orderBy: [datetime_DESC], filter: {storageClass: "Standard", datetime_geq: $recentFrom, datetime_lt: $to}) {
      max { payloadSize }
      dimensions { bucketName datetime }
    }
    infrequent: r2StorageAdaptiveGroups(limit: ${ROW_LIMIT}, orderBy: [datetime_DESC], filter: {storageClass: "InfrequentAccess", datetime_geq: $recentFrom, datetime_lt: $to}) {
      max { payloadSize }
      dimensions { bucketName datetime }
    }
  } }
}`;

const storageGroups = z.array(z.object({
  max: z.object({ payloadSize: z.number().nonnegative() }),
  dimensions: z.object({ bucketName: z.string(), datetime: z.string() }),
}));

const responseSchema = z.object({
  data: z.object({
    viewer: z.object({
      accounts: z.array(z.object({
        operations: z.array(z.object({
          sum: z.object({ requests: z.number().nonnegative() }),
          dimensions: z.object({ actionType: z.string(), responseStatusCode: z.union([z.number(), z.string()]).nullish() }),
        })).max(ROW_LIMIT - 1),
        standard: storageGroups,
        infrequent: storageGroups,
      })).length(1),
    }),
  }),
  errors: z.array(z.unknown()).max(0).nullish(),
});

/** Messages of this class are safe to log; others could quote the request and its token. */
class AnalyticsError extends Error {}

function latestPerBucket(groups: z.infer<typeof storageGroups>): number {
  const latest = new Map<string, { datetime: string; bytes: number }>();
  for (const { dimensions, max } of groups) {
    const seen = latest.get(dimensions.bucketName);
    if (!seen || dimensions.datetime > seen.datetime) {
      latest.set(dimensions.bucketName, { datetime: dimensions.datetime, bytes: max.payloadSize });
    }
  }
  return [...latest.values()].reduce((sum, bucket) => sum + bucket.bytes, 0);
}

/**
 * R2 usage of the whole Cloudflare account from its GraphQL analytics, read with an
 * "Account Analytics: Read" token (not the bucket keys). The figures lag behind, so callers compare
 * them with their own count. Cached for ten minutes, so a file request rarely waits for Cloudflare.
 */
export class CloudflareR2Usage implements IStorageAccountUsage {
  constructor(
    private readonly accountId: string,
    private readonly token: string,
    private readonly logger: ILogger,
    private readonly request: typeof fetch = fetch,
    private readonly cached: typeof getOrSet = getOrSet,
  ) {}

  read(): Promise<StorageAccountFigures | null> {
    const month = new Date().toISOString().slice(0, 7);
    // A failure is cached too, so an outage does not cost a timeout on every upload.
    return this.cached(cacheKey("storage", "account-usage", month), CACHE_SECONDS, () => this.query());
  }

  private async query(): Promise<StorageAccountFigures | null> {
    try {
      const now = new Date();
      const response = await this.request(ENDPOINT, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          query: QUERY,
          variables: {
            accountTag: this.accountId,
            monthStart: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString(),
            recentFrom: new Date(now.getTime() - STORAGE_SAMPLE_WINDOW_MS).toISOString(),
            to: now.toISOString(),
          },
        }),
      });
      if (!response.ok) throw new AnalyticsError(`HTTP ${response.status}`);
      const parsed = responseSchema.safeParse(await response.json());
      if (!parsed.success) throw new AnalyticsError("the response has errors or an unexpected shape");
      const account = parsed.data.data.viewer.accounts[0]!;

      let classAOps = 0;
      let classBOps = 0;
      for (const { dimensions, sum } of account.operations) {
        const status = Number(dimensions.responseStatusCode);
        // Cloudflare does not bill rejected sign-ins.
        if (status === 401 || status === 403) continue;
        const action = dimensions.actionType.replace(/[-_]/g, "").toLowerCase();
        if (CLASS_A.has(action)) classAOps += sum.requests;
        else if (CLASS_B.has(action)) classBOps += sum.requests;
      }
      return {
        storedBytes: latestPerBucket(account.standard) + latestPerBucket(account.infrequent),
        classAOps,
        classBOps,
        readAt: now.toISOString(),
      };
    } catch (error) {
      const reason = error instanceof AnalyticsError ? error.message : error instanceof Error ? error.name : "unknown";
      this.logger.warn("[CloudflareR2Usage] account figures unavailable, using our own count", { reason });
      return null;
    }
  }
}
