import type { PlanType } from "../../../Domain/types";
import { PLAN_RANK } from "../../../Domain/types";
import { getPlanDefinitionsCache } from "../../../Infrastructure/cache/planCache";
import { PLAN_LIMITS, isPlanType } from "../../../Domain/plan/planCatalog";

// Resolves the effective plan + feature entitlements for an SSO user, so the
// access token can carry them to spoke products (Boards/Whiteboard/...). See
// 01-tapiz-sso-fix.md + 02-tapiz-monetization.md.
//
// The plan is read from the denormalized license snapshot already present on the
// faculty/university rows (`OAuthService.getUserInfo` reads those rows anyway), so
// this adds no extra DB round-trips on the OAuth path. Feature list comes from the
// cached `plan_definitions` (Valkey, 24h TTL) with the hardcoded catalog as fallback.

export type BindingPlanSnapshot = {
  plan: string | null;
  licenseActive: boolean | null;
  licenseExpiresAt: Date | string | null;
};

/** Strongest usable plan across the user's faculty + university bindings. */
export function effectivePlan(snapshots: Array<BindingPlanSnapshot | null | undefined>, now = new Date()): PlanType {
  let best: PlanType = "starter";
  for (const s of snapshots) {
    if (!s || !s.licenseActive) continue;
    if (s.licenseExpiresAt) {
      const exp = typeof s.licenseExpiresAt === "string" ? new Date(s.licenseExpiresAt) : s.licenseExpiresAt;
      if (Number.isNaN(exp.getTime()) || exp < now) continue;
    }
    if (!s.plan || !isPlanType(s.plan)) continue;
    if (PLAN_RANK[s.plan] > PLAN_RANK[best]) best = s.plan;
  }
  return best;
}

/** Feature entitlements for a plan — cached plan_definitions first, hardcoded catalog fallback. */
export async function entitlementsForPlan(plan: PlanType): Promise<string[]> {
  const cached = await getPlanDefinitionsCache();
  const def = cached?.find((p) => p.name === plan);
  const features = def?.features ?? (PLAN_LIMITS[plan].features as readonly string[]);
  // "*" means "all features"; expand to the full known set so spokes get explicit keys.
  if (features.includes("*")) {
    const all = new Set<string>();
    const source = cached ?? Object.values(PLAN_LIMITS).map((l) => ({ features: l.features as readonly string[] }));
    for (const p of source) for (const f of p.features) if (f !== "*") all.add(f);
    return [...all];
  }
  return [...features];
}
