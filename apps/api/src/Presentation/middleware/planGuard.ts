import { createMiddleware } from "hono/factory";
import type { FeatureKey, PlanType } from "../../Domain/types";
import { PLAN_RANK } from "../../Domain/types";
import type { LicenseBoundType } from "../../Domain/models/License";
import { getLicenseSnapshots, snapshotIsUsable, strongestSnapshot } from "../../Infrastructure/cache/licenseCache";
import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";

declare module "hono" {
  interface ContextVariableMap {
    planDefinitionService: IPlanDefinitionService;
  }
}

function strongestPlan(a: PlanType, b: PlanType): PlanType {
  return PLAN_RANK[a] >= PLAN_RANK[b] ? a : b;
}

export const requireFeature = (feature: FeatureKey) =>
  createMiddleware(async (c, next) => {
    const user = c.get("user");
    let plan: PlanType = user.plan;

    const bindings: Array<{ boundType: LicenseBoundType; boundId: number }> = [];
    if (user.facultyId) bindings.push({ boundType: "faculty", boundId: user.facultyId });
    if (user.universityId) bindings.push({ boundType: "university", boundId: user.universityId });

    const snapshots = await getLicenseSnapshots(bindings);

    if (snapshots.some((s) => s)) {
      const snapshot = strongestSnapshot(snapshots);
      // Real-time revocation: when a cache entry is present, it is authoritative for that binding.
      // If both entries are absent we keep the verified JWT plan to avoid adding DB work to hot paths.
      plan = snapshotIsUsable(snapshot) ? strongestPlan(snapshot.plan, "starter") : "starter";
    }

    const planDefService = c.get("planDefinitionService");
    const planDef = await planDefService.getPlanByName(plan);
    const features: string[] = planDef.ok && planDef.value ? planDef.value.features : [];
    const hasFeature = features.includes("*") || features.includes(feature);

    if (!hasFeature) {
      return c.json(
        { message: `Ova funkcionalnost nije dostupna na ${plan} planu.` },
        403,
      );
    }
    await next();
  });
