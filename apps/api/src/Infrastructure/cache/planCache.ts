import { getValkeyClient } from "./valkeyClient";
import type { PlanDefinition } from "../../Domain/repositories/plan/IPlanDefinitionRepository";

// Plans change very rarely (months between edits), so a long TTL is appropriate.
// Explicit invalidation on every admin write keeps data fresh without short TTL overhead.
const PLAN_TTL_SECONDS = 86_400; // 24h
const CACHE_KEY = "plan_definitions";

// Best-effort warm-instance memo in front of the Valkey read: `requireFeature` runs on every
// feature-gated request (documents, quizzes incl. the quiz-start hot path, analytics,
// notifications), so shaving the Valkey round-trip matters under burst. Correctness never
// depends on this memo — it is purely an optimization: a plan edit is invalidated in Valkey
// immediately, but a warm instance holding a stale memo can serve it for up to 60s. Plans
// change on the order of months, so that staleness window is acceptable.
const PLAN_MEMO_TTL_MS = 60_000;
let planMemo: { plans: PlanDefinition[]; expiresAt: number } | null = null;

export async function setPlanDefinitionsCache(plans: PlanDefinition[]): Promise<void> {
  planMemo = { plans, expiresAt: Date.now() + PLAN_MEMO_TTL_MS };
  try {
    await getValkeyClient().setex(CACHE_KEY, PLAN_TTL_SECONDS, JSON.stringify(plans));
  } catch { /* cache is best effort */ }
}

export async function getPlanDefinitionsCache(): Promise<PlanDefinition[] | null> {
  if (planMemo && planMemo.expiresAt > Date.now()) return planMemo.plans;
  try {
    const raw = await getValkeyClient().get(CACHE_KEY);
    if (!raw) return null;
    const plans = JSON.parse(raw) as PlanDefinition[];
    planMemo = { plans, expiresAt: Date.now() + PLAN_MEMO_TTL_MS };
    return plans;
  } catch { return null; }
}

export async function invalidatePlanDefinitionsCache(): Promise<void> {
  planMemo = null;
  try {
    await getValkeyClient().del(CACHE_KEY);
  } catch { /* non-fatal */ }
}

/** Test seam: reset the warm-instance memo. Mirrors `setValkeyClient`. Not used by production code. */
export function __resetPlanDefinitionsMemoForTests(): void {
  planMemo = null;
}
