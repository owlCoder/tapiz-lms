import type { IStorageAdminService } from "../../../Domain/services/storage/IStorageAdminService";
import type { IStorageRulesRepository } from "../../../Domain/repositories/storage/IStorageRulesRepository";
import type { IStorageUsageRepository } from "../../../Domain/repositories/storage/IStorageUsageRepository";
import type { IStorageAccountUsage } from "../../../Domain/ports/IStorageAccountUsage";
import type {
  StorageAuditEntry, StorageAuditQuery, StorageBucketLimits, StorageBucketUsage, StorageFileTypePolicy, StorageLimits,
  StorageLimitsUpdate, StorageQuota, StorageQuotaWithUsage, StorageScopeTotal, StorageStatistics,
} from "../../../Domain/dto/storage/storageDtos";
import type { SubjectStorageUsageDto } from "../../../Domain/dto/subject/SubjectStorageUsageDto";
import { Ok, type Result } from "../../../shared/result";
import {
  DEFAULT_FILE_TYPES, DEFAULT_STORAGE_LIMITS, currentPeriod, effectiveLimits, isInScope, percentOf, scopeChain, usageState,
} from "./storageRules";

const DEFAULT_QUOTA_SOFT_PCT = 80;
const TREND_DAYS = 30;
const TOP_SCOPES = 10;

function bytesBelow(totals: StorageScopeTotal[], scope: string): number {
  return totals.reduce((sum, total) => (isInScope(scope, total.scope) ? sum + total.usedBytes : sum), 0);
}

export class StorageAdminService implements IStorageAdminService {
  constructor(
    private readonly rules: IStorageRulesRepository,
    private readonly usage: IStorageUsageRepository,
    private readonly account: IStorageAccountUsage | null = null,
  ) {}

  async listQuotas(scopePrefix?: string): Promise<Result<StorageQuotaWithUsage[]>> {
    const quotas = await this.rules.listQuotas(scopePrefix);
    if (!quotas.ok) return quotas;
    const totals = await this.usage.totalsByScope();
    if (!totals.ok) return totals;
    return Ok(quotas.value.map((quota) => {
      const usedBytes = bytesBelow(totals.value, quota.scope);
      return {
        ...quota,
        usage: {
          usedBytes,
          freeBytes: Math.max(0, quota.limitBytes - usedBytes),
          usedPct: percentOf(usedBytes, quota.limitBytes) ?? 0,
          state: usageState(usedBytes, quota.limitBytes, quota.softThresholdPct),
        },
      };
    }));
  }

  async setQuota(scope: string, limitBytes: number, softThresholdPct: number, actor: string): Promise<Result<StorageQuota>> {
    const saved = await this.rules.saveQuota({ scope, limitBytes, softThresholdPct, setBy: actor });
    if (saved.ok) await this.usage.writeAudit({ actor, action: "quota.set", scope, detail: { limitBytes, softThresholdPct } });
    return saved;
  }

  async deleteQuota(scope: string, actor: string): Promise<Result<void>> {
    const deleted = await this.rules.deleteQuota(scope);
    if (deleted.ok) await this.usage.writeAudit({ actor, action: "quota.delete", scope });
    return deleted;
  }

  async listFileTypePolicies(): Promise<Result<StorageFileTypePolicy[]>> {
    const policies = await this.rules.listFileTypePolicies();
    if (!policies.ok || policies.value.some((policy) => policy.scopePrefix === "")) return policies;
    return Ok([{ scopePrefix: "", ...DEFAULT_FILE_TYPES, setBy: "default", updatedAt: new Date(0) }, ...policies.value]);
  }

  async setFileTypePolicy(scope: string, allowedExt: string[], allowedMime: string[], actor: string): Promise<Result<StorageFileTypePolicy>> {
    const scopePrefix = scope === "global" ? "" : scope;
    const saved = await this.rules.saveFileTypePolicy({ scopePrefix, allowedExt, allowedMime, setBy: actor });
    if (saved.ok) await this.usage.writeAudit({ actor, action: "filetype.set", scope: scopePrefix, detail: { allowedExt, allowedMime } });
    return saved;
  }

  async deleteFileTypePolicy(scope: string, actor: string): Promise<Result<void>> {
    const scopePrefix = scope === "global" ? "" : scope;
    const deleted = await this.rules.deleteFileTypePolicy(scopePrefix);
    if (deleted.ok) await this.usage.writeAudit({ actor, action: "filetype.delete", scope: scopePrefix });
    return deleted;
  }

  async statistics(): Promise<Result<StorageStatistics>> {
    const totals = await this.usage.totalsByScope();
    if (!totals.ok) return totals;
    const objects = await this.usage.objectTotals();
    if (!objects.ok) return objects;
    const trend = await this.usage.uploadsPerDay(new Date(Date.now() - TREND_DAYS * 24 * 60 * 60 * 1000));
    if (!trend.ok) return trend;
    const totalBytes = totals.value.reduce((sum, total) => sum + total.usedBytes, 0);
    return Ok({
      totalFiles: totals.value.reduce((sum, total) => sum + total.fileCount, 0),
      totalBytes,
      totalObjects: objects.value.objects,
      totalObjectBytes: objects.value.bytes,
      // Share of the files' bytes that did not have to be stored again.
      dedupRatio: totalBytes > 0 ? Math.round((1 - objects.value.bytes / totalBytes) * 1000) / 1000 : 0,
      trend: trend.value,
      topScopes: [...totals.value].sort((a, b) => b.usedBytes - a.usedBytes).slice(0, TOP_SCOPES),
    });
  }

  searchAudit(query: StorageAuditQuery): Promise<Result<{ data: StorageAuditEntry[]; nextCursor: string | null }>> {
    return this.usage.searchAudit(query);
  }

  async bucketUsage(): Promise<Result<StorageBucketUsage>> {
    const limits = await this.limits();
    if (!limits.ok) return limits;
    const period = currentPeriod();
    const operations = await this.usage.operations(period);
    if (!operations.ok) return operations;
    const objects = await this.usage.objectTotals();
    if (!objects.ok) return objects;
    const totals = await this.usage.totalsByScope();
    if (!totals.ok) return totals;

    // By the first two segments, i.e. per faculty.
    const groups = new Map<string, StorageScopeTotal>();
    for (const total of totals.value) {
      const scope = total.scope.split("/").slice(0, 2).join("/");
      const group = groups.get(scope) ?? { scope, usedBytes: 0, fileCount: 0 };
      group.usedBytes += total.usedBytes;
      group.fileCount += total.fileCount;
      groups.set(scope, group);
    }
    const account = (await this.account?.read()) ?? null;
    const { storageBytesLimit, classAOpsLimit, classBOpsLimit, softThresholdPct } = limits.value;
    const metric = (own: number, counted: number | null, limit: number) => {
      const used = Math.max(own, counted ?? 0);
      return { used, limit, usedPct: percentOf(used, limit) ?? 0, own, account: counted };
    };
    const stored = objects.value.bytes;
    return Ok({
      period,
      storage: metric(stored, account?.storedBytes ?? null, storageBytesLimit),
      classAOps: metric(operations.value.classAOps, account?.classAOps ?? null, classAOpsLimit),
      classBOps: metric(operations.value.classBOps, account?.classBOps ?? null, classBOpsLimit),
      softThresholdPct,
      maximums: { ...DEFAULT_STORAGE_LIMITS },
      account: { configured: this.account !== null, readAt: account?.readAt ?? null },
      breakdown: [...groups.values()]
        .sort((a, b) => b.usedBytes - a.usedBytes)
        .map((group) => ({ ...group, pctOfProviderStorage: percentOf(group.usedBytes, stored) })),
    });
  }

  /** A field left out stays as it is. Nothing goes above the free plan. */
  async setLimits(update: StorageLimitsUpdate, actor: string): Promise<Result<StorageLimits>> {
    const current = await this.limits();
    if (!current.ok) return current;
    const next = effectiveLimits({ ...current.value, ...update });
    const saved = await this.rules.saveLimits({ ...next, setBy: actor });
    if (saved.ok) await this.usage.writeAudit({ actor, action: "provider_limit.set", detail: { ...next } });
    return saved;
  }

  /** The usage of one scope, against the nearest quota at or above it. */
  async scopeUsage(scope: string): Promise<Result<SubjectStorageUsageDto>> {
    const chain = scopeChain(scope);
    const quotas = await this.rules.findQuotas(chain);
    if (!quotas.ok) return quotas;
    const used = await this.usage.scopeBytes(scope);
    if (!used.ok) return used;
    const nearest = chain.map((candidate) => quotas.value.find((quota) => quota.scope === candidate)).find(Boolean);
    const limitBytes = nearest?.limitBytes ?? null;
    const softThresholdPct = nearest?.softThresholdPct ?? DEFAULT_QUOTA_SOFT_PCT;
    return Ok({
      scope,
      limitBytes,
      usedBytes: used.value,
      freeBytes: limitBytes === null ? null : Math.max(limitBytes - used.value, 0),
      usedPct: percentOf(used.value, limitBytes),
      softThresholdPct,
      state: usageState(used.value, limitBytes, softThresholdPct),
    });
  }

  private async limits(): Promise<Result<StorageBucketLimits>> {
    const saved = await this.rules.findLimits();
    return saved.ok ? Ok(effectiveLimits(saved.value)) : saved;
  }
}
