/**
 * `/api/v2/usage` + `/api/v2/usage/batch` — response shape matches
 * planstorage.md section 4 EXACTLY: scope, limitBytes, usedBytes, freeBytes,
 * usedPct, softThresholdPct, state ('ok'|'warning'|'exceeded'), optional
 * breakdown[] (children, when ?includeChildren=true).
 */
import { eq, like } from "drizzle-orm";
import { db } from "../db/client";
import { storageUsage, quotas } from "../db/schema";
import { resolveEffectiveQuota } from "./quotaService";

export interface UsageResponse {
  scope: string;
  limitBytes: number | null;
  usedBytes: number;
  freeBytes: number | null;
  usedPct: number | null;
  softThresholdPct: number;
  state: "ok" | "warning" | "exceeded";
  breakdown?: { scope: string; usedBytes: number; limitBytes: number | null }[];
}

const DEFAULT_SOFT_PCT = 80;

async function loadUsedBytes(scope: string): Promise<number> {
  const rows = await db.select().from(storageUsage).where(eq(storageUsage.scope, scope)).limit(1);
  return rows[0]?.usedBytes ?? 0;
}

function deriveState(usedBytes: number, limitBytes: number | null, softPct: number): "ok" | "warning" | "exceeded" {
  if (limitBytes === null) return "ok";
  if (usedBytes > limitBytes) return "exceeded";
  const pct = (usedBytes / limitBytes) * 100;
  if (pct >= softPct) return "warning";
  return "ok";
}

export async function getUsage(scope: string, includeChildren: boolean): Promise<UsageResponse> {
  const [usedBytes, effective] = await Promise.all([loadUsedBytes(scope), resolveEffectiveQuota(scope)]);
  const limitBytes = effective.limitBytes;
  const softPct =
    effective.inheritedChain[0]?.softThresholdPct ??
    (effective.definedAt
      ? (await resolveSoftPct(effective.definedAt)) ?? DEFAULT_SOFT_PCT
      : DEFAULT_SOFT_PCT);

  const response: UsageResponse = {
    scope,
    limitBytes,
    usedBytes,
    freeBytes: limitBytes === null ? null : Math.max(limitBytes - usedBytes, 0),
    usedPct: limitBytes === null ? null : Math.round((usedBytes / limitBytes) * 1000) / 10,
    softThresholdPct: softPct,
    state: deriveState(usedBytes, limitBytes, softPct),
  };

  if (includeChildren) {
    const childRows = await db
      .select()
      .from(storageUsage)
      .where(like(storageUsage.scope, `${scope}/%`));
    response.breakdown = await Promise.all(
      childRows.map(async (row) => {
        const childQuota = await resolveEffectiveQuota(row.scope);
        return { scope: row.scope, usedBytes: row.usedBytes, limitBytes: childQuota.limitBytes };
      }),
    );
  }

  return response;
}

async function resolveSoftPct(scope: string): Promise<number | null> {
  const rows = await db.select().from(quotas).where(eq(quotas.scope, scope)).limit(1);
  return rows[0]?.softThresholdPct ?? null;
}

export async function getUsageBatch(scopes: string[]): Promise<UsageResponse[]> {
  return Promise.all(scopes.map((scope) => getUsage(scope, false)));
}
