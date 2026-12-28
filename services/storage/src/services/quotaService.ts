/**
 * Quota resolution + enforcement.
 *
 * Two DISTINCT algorithms per planstorage.md section 2 — do not conflate:
 *
 *  1. Effective quota DISPLAY (`GET /api/v2/quota`) — nearest-defined-limit-
 *     wins walking scope→root (rule 1). Used to show "what limit applies to
 *     you and who set it."
 *
 *  2. Enforcement on upload (rule 2) — an upload of N bytes must pass
 *     `usage + N <= limit` at EVERY ancestor scope that has ANY defined
 *     quota row, not just the nearest one. A subject-level override can
 *     never let usage "borrow" past a faculty cap: if user, subject, AND
 *     faculty all have defined limits, all three are checked independently.
 *     Getting this wrong (checking only the nearest) is explicitly called
 *     out in the spec as a common mistake.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "../db/client";
import { quotas, storageUsage } from "../db/schema";
import { getOrSetJson, invalidate } from "../cache/cache";

export interface QuotaRow {
  scope: string;
  limitBytes: number;
  softThresholdPct: number;
}

export interface UsageState {
  scope: string;
  limitBytes: number | null;
  usedBytes: number;
  freeBytes: number | null;
  usedPct: number | null;
  softThresholdPct: number;
  state: "ok" | "warning" | "exceeded";
}

const DEFAULT_SOFT_PCT = 80;

export function ancestorScopes(scope: string): string[] {
  const segments = scope.split("/").filter(Boolean);
  const scopes: string[] = [];
  for (let i = segments.length; i >= 0; i--) {
    scopes.push(segments.slice(0, i).join("/"));
  }
  return scopes.filter((s, idx, arr) => arr.indexOf(s) === idx); // dedupe (handles root '' once)
}

async function loadQuotaRow(scope: string): Promise<QuotaRow | null> {
  return getOrSetJson(`quota-row:${scope}`, 60, async () => {
    const rows = await db.select().from(quotas).where(eq(quotas.scope, scope)).limit(1);
    const row = rows[0];
    if (!row) return null;
    return { scope: row.scope, limitBytes: row.limitBytes, softThresholdPct: row.softThresholdPct };
  });
}

/** All ancestor scopes (including `scope` itself) that have an explicitly defined quota row. */
export async function loadDefinedAncestorQuotas(scope: string): Promise<QuotaRow[]> {
  const candidates = ancestorScopes(scope).filter((s) => s !== "");
  const results = await Promise.all(candidates.map(loadQuotaRow));
  return results.filter((r): r is QuotaRow => r !== null);
}

/** Rule 1: nearest-defined-limit-wins, for display purposes. */
export async function resolveEffectiveQuota(
  scope: string,
): Promise<{ limitBytes: number | null; definedAt: string | null; inheritedChain: QuotaRow[] }> {
  const chain = await loadDefinedAncestorQuotas(scope);
  // chain order follows ancestorScopes (full scope first, walking to root)
  const chainByCloseness = ancestorScopes(scope)
    .filter((s) => s !== "")
    .map((s) => chain.find((q) => q.scope === s))
    .filter((q): q is QuotaRow => q !== undefined);

  const nearest = chainByCloseness[0] ?? null;
  return {
    limitBytes: nearest?.limitBytes ?? null,
    definedAt: nearest?.scope ?? null,
    inheritedChain: chainByCloseness.slice(1),
  };
}

async function loadUsage(scope: string): Promise<number> {
  const cacheKey = `usage:${scope}`;
  const cached = await getOrSetJson(cacheKey, 15, async () => {
    const rows = await db.select().from(storageUsage).where(eq(storageUsage.scope, scope)).limit(1);
    return rows[0]?.usedBytes ?? 0;
  });
  return cached;
}

export interface QuotaCheckResult {
  ok: boolean;
  violatedScope?: string;
  limitBytes?: number;
  usedBytes?: number;
}

/**
 * Rule 2 enforcement: check `usage + additionalBytes <= limit` independently
 * at every ancestor scope that has a defined quota row. Returns the FIRST
 * violated scope found (closest to root checked first is not required by
 * spec; we check nearest-to-root-inclusive in ancestor order for a
 * deterministic, stable violatedScope in the response).
 */
export async function checkQuotaRollup(scope: string, additionalBytes: number): Promise<QuotaCheckResult> {
  const definedScopes = await loadDefinedAncestorQuotas(scope);
  for (const q of definedScopes) {
    const used = await loadUsage(q.scope);
    if (used + additionalBytes > q.limitBytes) {
      return { ok: false, violatedScope: q.scope, limitBytes: q.limitBytes, usedBytes: used };
    }
  }
  return { ok: true };
}

/**
 * Applies a usage delta (positive on upload/commit, negative on delete/purge)
 * as a single atomic upsert — `used_bytes`/`file_count` are incremented in
 * place via SQL (`GREATEST(0, ...)` clamps against drift going negative),
 * so concurrent commits against the same scope serialize through Postgres'
 * row lock rather than racing in application code (spec section 11:
 * "increment kroz PG transakciju, serijalizovano po scope redu").
 */
export async function applyUsageDelta(scope: string, deltaBytes: number, deltaFileCount: number): Promise<void> {
  await db
    .insert(storageUsage)
    .values({ scope, usedBytes: Math.max(deltaBytes, 0), fileCount: Math.max(deltaFileCount, 0) })
    .onConflictDoUpdate({
      target: storageUsage.scope,
      set: {
        usedBytes: sql`GREATEST(0, ${storageUsage.usedBytes} + ${deltaBytes})`,
        fileCount: sql`GREATEST(0, ${storageUsage.fileCount} + ${deltaFileCount})`,
      },
    });
  await invalidate(`usage:${scope}`);
}
