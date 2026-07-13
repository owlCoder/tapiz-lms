/**
 * Provider-level usage guard — separate from the LMS-scope `quotas`/`storage_usage`
 * tables. R2's free tier (and other providers' free/entry tiers) has NO hard cap of
 * its own on storage/ops, so nothing stops silent overage/billing surprises unless
 * this service tracks and blocks it itself.
 *
 * Tracks 3 independent monthly counters per provider (`provider_usage`, keyed by
 * `period` = 'YYYY-MM' so a new month is a fresh row, no cron-driven reset needed):
 *  - storageBytes  — current total bytes stored (set via reconciliation, not delta-summed,
 *                    since storage is a point-in-time gauge, not a per-request counter)
 *  - classAOps     — writes/lists (PUT, multipart parts, DELETE, presigned-upload issuance)
 *  - classBOps     — reads (GET, HEAD, presigned-download issuance)
 *
 * Presigned URLs are counted at ISSUANCE, not at actual browser use — the service has
 * no visibility into whether an issued presigned URL is ever exercised, so issuance is
 * the closest available approximation and errs toward counting slightly high, never low.
 */
import { eq, and, sql } from "drizzle-orm";
import { db } from "../db/client";
import { providerLimits, providerUsage } from "../db/schema";
import { getOrSetJson, invalidate } from "../cache/cache";
import { writeAudit } from "./auditService";

export type ProviderOpClass = "A" | "B";

function currentPeriod(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export interface ProviderLimitRow {
  providerId: string;
  storageBytesLimit: number | null;
  classAOpsLimit: number | null;
  classBOpsLimit: number | null;
  softThresholdPct: number;
}

async function loadLimits(providerId: string): Promise<ProviderLimitRow | null> {
  return getOrSetJson(`provider-limits:${providerId}`, 60, async () => {
    const rows = await db.select().from(providerLimits).where(eq(providerLimits.providerId, providerId)).limit(1);
    return rows[0] ?? null;
  });
}

async function loadUsage(providerId: string, period: string) {
  const cacheKey = `provider-usage:${providerId}:${period}`;
  return getOrSetJson(cacheKey, 20, async () => {
    const rows = await db
      .select()
      .from(providerUsage)
      .where(and(eq(providerUsage.providerId, providerId), eq(providerUsage.period, period)))
      .limit(1);
    return rows[0] ?? { storageBytes: 0, classAOps: 0, classBOps: 0 };
  });
}

export class ProviderQuotaReachedError extends Error {
  constructor(
    public readonly providerId: string,
    public readonly limitKind: "storage" | "classAOps" | "classBOps",
    public readonly limitValue: number,
    public readonly usedValue: number,
  ) {
    super("PROVIDER_QUOTA_REACHED");
  }
}

/** Shared 503 body for routes catching `ProviderQuotaReachedError` — the request itself
 * is valid, the provider account is the thing that's exhausted, hence 503 not 4xx. */
export function providerQuotaReachedBody(err: ProviderQuotaReachedError) {
  return {
    error: "PROVIDER_QUOTA_REACHED" as const,
    providerId: err.providerId,
    limitKind: err.limitKind,
    limitValue: err.limitValue,
    usedValue: err.usedValue,
  };
}

/**
 * Pre-flight check before an operation that would push a counter past its soft
 * threshold (default 90%). Checks all 3 limit kinds that have a configured cap;
 * `opClass`/`additionalBytes` describe the operation about to happen so the check
 * can look at "would this push us over" rather than only "are we already over."
 */
export async function checkProviderQuota(
  providerId: string,
  opClass: ProviderOpClass | null,
  additionalBytes = 0,
): Promise<void> {
  const limits = await loadLimits(providerId);
  if (!limits) return; // no configured cap for this provider — nothing to enforce

  const period = currentPeriod();
  const usage = await loadUsage(providerId, period);
  const pct = limits.softThresholdPct / 100;

  if (limits.storageBytesLimit != null && additionalBytes > 0) {
    const projected = usage.storageBytes + additionalBytes;
    if (projected > limits.storageBytesLimit * pct) {
      throw new ProviderQuotaReachedError(providerId, "storage", limits.storageBytesLimit, usage.storageBytes);
    }
  }
  if (opClass === "A" && limits.classAOpsLimit != null) {
    if (usage.classAOps + 1 > limits.classAOpsLimit * pct) {
      throw new ProviderQuotaReachedError(providerId, "classAOps", limits.classAOpsLimit, usage.classAOps);
    }
  }
  if (opClass === "B" && limits.classBOpsLimit != null) {
    if (usage.classBOps + 1 > limits.classBOpsLimit * pct) {
      throw new ProviderQuotaReachedError(providerId, "classBOps", limits.classBOpsLimit, usage.classBOps);
    }
  }
}

/** Records that an operation happened — call AFTER the provider call actually succeeds. */
export async function recordProviderOp(providerId: string, opClass: ProviderOpClass): Promise<void> {
  const period = currentPeriod();
  await db
    .insert(providerUsage)
    .values({
      providerId,
      period,
      classAOps: opClass === "A" ? 1 : 0,
      classBOps: opClass === "B" ? 1 : 0,
    })
    .onConflictDoUpdate({
      target: [providerUsage.providerId, providerUsage.period],
      set: {
        classAOps: opClass === "A" ? sql`${providerUsage.classAOps} + 1` : providerUsage.classAOps,
        classBOps: opClass === "B" ? sql`${providerUsage.classBOps} + 1` : providerUsage.classBOps,
        updatedAt: new Date(),
      },
    });
  await invalidate(`provider-usage:${providerId}:${period}`);
}

/**
 * Incremental storage-bytes delta on new physical object writes (dedup hits add
 * no new bytes on the provider, so callers should skip this for dedup'd uploads).
 * Drift is corrected by `setProviderStorageBytes` in the periodic reconciliation pass.
 */
export async function applyProviderStorageDelta(providerId: string, deltaBytes: number): Promise<void> {
  const period = currentPeriod();
  await db
    .insert(providerUsage)
    .values({ providerId, period, storageBytes: Math.max(deltaBytes, 0) })
    .onConflictDoUpdate({
      target: [providerUsage.providerId, providerUsage.period],
      set: {
        storageBytes: sql`GREATEST(0, ${providerUsage.storageBytes} + ${deltaBytes})`,
        updatedAt: new Date(),
      },
    });
  await invalidate(`provider-usage:${providerId}:${period}`);
}

/** Reconciles the storage-bytes gauge from `objects` — call from the periodic reconciliation pass. */
export async function setProviderStorageBytes(providerId: string, totalBytes: number): Promise<void> {
  const period = currentPeriod();
  await db
    .insert(providerUsage)
    .values({ providerId, period, storageBytes: totalBytes })
    .onConflictDoUpdate({
      target: [providerUsage.providerId, providerUsage.period],
      set: { storageBytes: totalBytes, updatedAt: new Date() },
    });
  await invalidate(`provider-usage:${providerId}:${period}`);
}

export interface ProviderUsageSummary {
  providerId: string;
  period: string;
  storage: { usedBytes: number; limitBytes: number | null; usedPct: number | null };
  classAOps: { used: number; limit: number | null; usedPct: number | null };
  classBOps: { used: number; limit: number | null; usedPct: number | null };
  softThresholdPct: number;
}

export async function getProviderUsageSummary(providerId: string): Promise<ProviderUsageSummary> {
  const period = currentPeriod();
  const [limits, usage] = await Promise.all([loadLimits(providerId), loadUsage(providerId, period)]);
  const softThresholdPct = limits?.softThresholdPct ?? 90;
  const pctOf = (used: number, limit: number | null) => (limit ? Math.round((used / limit) * 1000) / 10 : null);

  return {
    providerId,
    period,
    storage: {
      usedBytes: usage.storageBytes,
      limitBytes: limits?.storageBytesLimit ?? null,
      usedPct: pctOf(usage.storageBytes, limits?.storageBytesLimit ?? null),
    },
    classAOps: {
      used: usage.classAOps,
      limit: limits?.classAOpsLimit ?? null,
      usedPct: pctOf(usage.classAOps, limits?.classAOpsLimit ?? null),
    },
    classBOps: {
      used: usage.classBOps,
      limit: limits?.classBOpsLimit ?? null,
      usedPct: pctOf(usage.classBOps, limits?.classBOpsLimit ?? null),
    },
    softThresholdPct,
  };
}

export interface SetProviderLimitInput {
  storageBytesLimit?: number | null;
  classAOpsLimit?: number | null;
  classBOpsLimit?: number | null;
  softThresholdPct?: number;
}

/**
 * Fields are all optional on the input (partial update, e.g. "just change the
 * threshold %") — `undefined` means "leave as-is," while an explicit `null`
 * means "clear this limit." Distinguishing the two requires merging against
 * the existing row rather than defaulting omitted fields to null/90.
 */
export async function setProviderLimit(providerId: string, input: SetProviderLimitInput, setBy: string) {
  const existingRows = await db.select().from(providerLimits).where(eq(providerLimits.providerId, providerId)).limit(1);
  const existing = existingRows[0];

  const merged = {
    storageBytesLimit: "storageBytesLimit" in input ? (input.storageBytesLimit ?? null) : (existing?.storageBytesLimit ?? null),
    classAOpsLimit: "classAOpsLimit" in input ? (input.classAOpsLimit ?? null) : (existing?.classAOpsLimit ?? null),
    classBOpsLimit: "classBOpsLimit" in input ? (input.classBOpsLimit ?? null) : (existing?.classBOpsLimit ?? null),
    softThresholdPct: input.softThresholdPct ?? existing?.softThresholdPct ?? 90,
  };

  const [row] = await db
    .insert(providerLimits)
    .values({ providerId, ...merged, setBy })
    .onConflictDoUpdate({
      target: providerLimits.providerId,
      set: { ...merged, setBy, updatedAt: new Date() },
    })
    .returning();
  await invalidate(`provider-limits:${providerId}`);
  await writeAudit({ actor: setBy, action: "provider_limit.set", scope: null, detail: { providerId, ...merged } });
  return row;
}

export async function listProviderLimits() {
  return db.select().from(providerLimits);
}
