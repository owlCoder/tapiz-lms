/**
 * Admin plane business logic — quotas/file-types CRUD, statistics, audit
 * search, lifecycle/retention policies, providers, migrations.
 */
import { and, desc, eq, gte, like, lte, sql } from "drizzle-orm";
import { db } from "../db/client";
import {
  quotas,
  fileTypePolicies,
  auditLog,
  lifecyclePolicies,
  retentionPolicies,
  storageProviders,
  files,
  objects,
  jobs,
  storageUsage,
} from "../db/schema";
import { invalidate } from "../cache/cache";
import type { SetQuotaInput, SetFileTypePolicyInput, SetLifecyclePolicyInput, SetRetentionPolicyInput, CreateMigrationInput } from "../schemas/adminSchemas";
import { writeAudit } from "./auditService";

// ── Quotas ───────────────────────────────────────────────────────────────────

function usageState(usedBytes: number, limitBytes: number, softThresholdPct: number): "ok" | "warning" | "exceeded" {
  if (usedBytes >= limitBytes) return "exceeded";
  if (usedBytes >= limitBytes * (softThresholdPct / 100)) return "warning";
  return "ok";
}

export async function listQuotas(scopePrefix?: string) {
  const rows = scopePrefix
    ? await db.select().from(quotas).where(like(quotas.scope, `${scopePrefix}%`))
    : await db.select().from(quotas);
  if (rows.length === 0) return rows.map((row) => ({ ...row, usage: undefined }));

  const usageRows = await db
    .select()
    .from(storageUsage)
    .where(sql`${storageUsage.scope} IN ${rows.map((r) => r.scope)}`);
  const usageByScope = new Map(usageRows.map((u) => [u.scope, u]));

  return rows.map((row) => {
    const usage = usageByScope.get(row.scope);
    const usedBytes = usage?.usedBytes ?? 0;
    return {
      ...row,
      usage: {
        usedBytes,
        freeBytes: row.limitBytes != null ? Math.max(0, row.limitBytes - usedBytes) : null,
        usedPct: row.limitBytes ? (usedBytes / row.limitBytes) * 100 : 0,
        state: row.limitBytes != null ? usageState(usedBytes, row.limitBytes, row.softThresholdPct) : "ok",
      },
    };
  });
}

export async function setQuota(scope: string, input: SetQuotaInput, setBy: string) {
  const [row] = await db
    .insert(quotas)
    .values({ scope, limitBytes: input.limitBytes, softThresholdPct: input.softThresholdPct, setBy })
    .onConflictDoUpdate({
      target: quotas.scope,
      set: { limitBytes: input.limitBytes, softThresholdPct: input.softThresholdPct, setBy, updatedAt: new Date() },
    })
    .returning();
  await invalidate(`quota-row:${scope}`);
  await writeAudit({ actor: setBy, action: "quota.set", scope, detail: input });
  return row;
}

export async function deleteQuota(scope: string, actor: string) {
  await db.delete(quotas).where(eq(quotas.scope, scope));
  await invalidate(`quota-row:${scope}`);
  await writeAudit({ actor, action: "quota.delete", scope, detail: {} });
}

// ── File-type policies ──────────────────────────────────────────────────────

export async function listFileTypePolicies() {
  return db.select().from(fileTypePolicies);
}

export async function setFileTypePolicy(scope: string, input: SetFileTypePolicyInput, setBy: string) {
  const scopePrefix = scope === "global" ? "" : scope;
  const [row] = await db
    .insert(fileTypePolicies)
    .values({ scopePrefix, allowedExt: input.allowedExt, allowedMime: input.allowedMime, setBy })
    .onConflictDoUpdate({
      target: fileTypePolicies.scopePrefix,
      set: { allowedExt: input.allowedExt, allowedMime: input.allowedMime, setBy, updatedAt: new Date() },
    })
    .returning();
  await invalidate(`filetype-policy:${scopePrefix}`);
  await writeAudit({ actor: setBy, action: "filetype.set", scope: scopePrefix, detail: input });
  return row;
}

export async function deleteFileTypePolicy(scope: string, actor: string) {
  const scopePrefix = scope === "global" ? "" : scope;
  await db.delete(fileTypePolicies).where(eq(fileTypePolicies.scopePrefix, scopePrefix));
  await invalidate(`filetype-policy:${scopePrefix}`);
  await writeAudit({ actor, action: "filetype.delete", scope: scopePrefix, detail: {} });
}

// ── Statistics ───────────────────────────────────────────────────────────────

export interface StatisticsResponse {
  totalFiles: number;
  totalBytes: number;
  totalObjects: number;
  totalObjectBytes: number;
  dedupRatio: number;
  trend: { date: string; bytesAdded: number; filesAdded: number }[];
  topScopes: { scope: string; usedBytes: number; fileCount: number }[];
}

export async function getStatistics(): Promise<StatisticsResponse> {
  const [fileAgg] = await db
    .select({ count: sql<number>`count(*)::int`, bytes: sql<number>`coalesce(sum(${files.sizeBytes}),0)::bigint` })
    .from(files)
    .where(sql`${files.deletedAt} IS NULL`);

  const [objectAgg] = await db
    .select({ count: sql<number>`count(*)::int`, bytes: sql<number>`coalesce(sum(${objects.sizeBytes}),0)::bigint` })
    .from(objects);

  const topScopes = await db
    .select({ scope: storageUsage.scope, usedBytes: storageUsage.usedBytes, fileCount: storageUsage.fileCount })
    .from(storageUsage)
    .orderBy(desc(storageUsage.usedBytes))
    .limit(10);

  const trendRows = await db
    .select({
      date: sql<string>`to_char(${files.createdAt}, 'YYYY-MM-DD')`,
      bytesAdded: sql<number>`coalesce(sum(${files.sizeBytes}),0)::bigint`,
      filesAdded: sql<number>`count(*)::int`,
    })
    .from(files)
    .where(sql`${files.createdAt} >= now() - interval '30 days'`)
    .groupBy(sql`to_char(${files.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`to_char(${files.createdAt}, 'YYYY-MM-DD')`);

  const totalFiles = Number(fileAgg?.count ?? 0);
  const totalBytes = Number(fileAgg?.bytes ?? 0);
  const totalObjectBytes = Number(objectAgg?.bytes ?? 0);
  const dedupRatio = totalBytes > 0 ? Math.round((1 - totalObjectBytes / totalBytes) * 1000) / 1000 : 0;

  return {
    totalFiles,
    totalBytes,
    totalObjects: Number(objectAgg?.count ?? 0),
    totalObjectBytes,
    dedupRatio,
    trend: trendRows.map((r) => ({ date: r.date, bytesAdded: Number(r.bytesAdded), filesAdded: Number(r.filesAdded) })),
    topScopes: topScopes.map((s) => ({ scope: s.scope, usedBytes: s.usedBytes, fileCount: s.fileCount })),
  };
}

// ── Audit search ─────────────────────────────────────────────────────────────

export interface AuditSearchParams {
  scope?: string;
  actor?: string;
  action?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

export interface AuditSearchResult {
  data: (typeof auditLog.$inferSelect)[];
  nextCursor: string | null;
}

export async function searchAudit(params: AuditSearchParams): Promise<AuditSearchResult> {
  const conditions = [];
  if (params.scope) conditions.push(like(auditLog.scope, `${params.scope}%`));
  if (params.actor) conditions.push(eq(auditLog.actor, params.actor));
  if (params.action) conditions.push(eq(auditLog.action, params.action));
  if (params.from) conditions.push(gte(auditLog.ts, new Date(params.from)));
  if (params.to) conditions.push(lte(auditLog.ts, new Date(params.to)));
  if (params.cursor) conditions.push(sql`${auditLog.id} < ${Number(params.cursor)}`);

  const limit = params.limit ?? 100;
  const query = db.select().from(auditLog);
  const rows = conditions.length
    ? await query.where(and(...conditions)).orderBy(desc(auditLog.id)).limit(limit + 1)
    : await query.orderBy(desc(auditLog.id)).limit(limit + 1);

  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;
  return { data, nextCursor: hasMore ? String(data[data.length - 1].id) : null };
}

// ── Lifecycle / retention policies ──────────────────────────────────────────

export async function listLifecyclePolicies() {
  return db.select().from(lifecyclePolicies);
}

export async function upsertLifecyclePolicy(input: SetLifecyclePolicyInput, actor: string) {
  const [row] = await db
    .insert(lifecyclePolicies)
    .values({ scopePrefix: input.scopePrefix, rule: input.rule, enabled: input.enabled })
    .returning();
  await writeAudit({ actor, action: "lifecycle.set", scope: input.scopePrefix, detail: input });
  return row;
}

export async function listRetentionPolicies() {
  return db.select().from(retentionPolicies);
}

export async function upsertRetentionPolicy(input: SetRetentionPolicyInput, actor: string) {
  const [row] = await db
    .insert(retentionPolicies)
    .values({
      scopePrefix: input.scopePrefix,
      minRetainDays: input.minRetainDays,
      legalHold: input.legalHold,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined,
    })
    .returning();
  await writeAudit({ actor, action: "retention.set", scope: input.scopePrefix, detail: input });
  return row;
}

// ── Providers / migrations ──────────────────────────────────────────────────

export async function listProviders() {
  const rows = await db.select().from(storageProviders);
  // Never expose credentials_ref value resolution — it's already just an env var NAME, but keep the
  // response shape explicit in case the column set grows later.
  return rows;
}

export async function createMigration(input: CreateMigrationInput, actor: string) {
  const [job] = await db
    .insert(jobs)
    .values({
      kind: "provider_migrate",
      payload: { fromProviderId: input.fromProviderId, toProviderId: input.toProviderId, scopePrefix: input.scopePrefix },
      state: "queued",
    })
    .returning();
  await writeAudit({ actor, action: "migration.create", detail: input });
  return job;
}

export async function getMigration(id: number) {
  const rows = await db.select().from(jobs).where(and(eq(jobs.id, id), eq(jobs.kind, "provider_migrate")));
  return rows[0] ?? null;
}

// ── Provider usage breakdown by top-level scope (e.g. per faculty) ─────────

export interface ProviderScopeBreakdownEntry {
  scope: string;
  usedBytes: number;
  fileCount: number;
  pctOfProviderStorage: number | null;
}

/**
 * Rolls `storage_usage` rows up to their top-2-segment scope (e.g.
 * "lms/faculty:42/subject:301" -> "lms/faculty:42") so admins can see which
 * faculty/tenant is consuming how much of the GLOBAL provider budget — distinct
 * from the LMS-hierarchy quota rollup in quotaService (which checks per-scope
 * caps, not "share of provider total").
 */
export async function getProviderScopeBreakdown(providerStorageBytes: number): Promise<ProviderScopeBreakdownEntry[]> {
  const rows = await db.select({ scope: storageUsage.scope, usedBytes: storageUsage.usedBytes, fileCount: storageUsage.fileCount }).from(storageUsage);

  const byTopScope = new Map<string, { usedBytes: number; fileCount: number }>();
  for (const row of rows) {
    const segments = row.scope.split("/").filter(Boolean);
    const topScope = segments.slice(0, 2).join("/") || row.scope;
    const acc = byTopScope.get(topScope) ?? { usedBytes: 0, fileCount: 0 };
    acc.usedBytes += row.usedBytes;
    acc.fileCount += row.fileCount;
    byTopScope.set(topScope, acc);
  }

  return Array.from(byTopScope.entries())
    .map(([scope, agg]) => ({
      scope,
      usedBytes: agg.usedBytes,
      fileCount: agg.fileCount,
      pctOfProviderStorage: providerStorageBytes > 0 ? Math.round((agg.usedBytes / providerStorageBytes) * 1000) / 10 : null,
    }))
    .sort((a, b) => b.usedBytes - a.usedBytes);
}
