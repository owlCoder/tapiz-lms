import { getValkeyClient } from "./valkeyClient";
import type { PlanDefinition } from "../../Domain/repositories/plan/IPlanDefinitionRepository";

// Plans change very rarely (months between edits), so a long TTL is appropriate.
// Explicit invalidation on every admin write keeps data fresh without short TTL overhead.
const PLAN_TTL_SECONDS = 86_400; // 24h
const CACHE_KEY = "plan_definitions";

export async function setPlanDefinitionsCache(plans: PlanDefinition[]): Promise<void> {
  try {
    await getValkeyClient().setex(CACHE_KEY, PLAN_TTL_SECONDS, JSON.stringify(plans));
  } catch { /* cache is best effort */ }
}

export async function getPlanDefinitionsCache(): Promise<PlanDefinition[] | null> {
  try {
    const raw = await getValkeyClient().get(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PlanDefinition[];
  } catch { return null; }
}

export async function invalidatePlanDefinitionsCache(): Promise<void> {
  try {
    await getValkeyClient().del(CACHE_KEY);
  } catch { /* non-fatal */ }
}
