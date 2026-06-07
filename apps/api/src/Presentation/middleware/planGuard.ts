import { createMiddleware } from "hono/factory";
import type { FeatureKey, PlanType } from "../../Domain/types";
import { hasPlanFeature, PLAN_RANK } from "../../Domain/types";
import { getLicenseSnapshot, snapshotIsUsable, strongestSnapshot } from "../../Infrastructure/cache/licenseCache";

function strongestPlan(a: PlanType, b: PlanType): PlanType {
  return PLAN_RANK[a] >= PLAN_RANK[b] ? a : b;
}

export const requireFeature = (feature: FeatureKey) =>
  createMiddleware(async (c, next) => {
    const user = c.get("user");
    let plan: PlanType = user.plan;

    const [facultySnapshot, universitySnapshot] = await Promise.all([
      user.facultyId ? getLicenseSnapshot("faculty", user.facultyId) : Promise.resolve(null),
      user.universityId ? getLicenseSnapshot("university", user.universityId) : Promise.resolve(null),
    ]);

    if (facultySnapshot || universitySnapshot) {
      const snapshot = strongestSnapshot([facultySnapshot, universitySnapshot]);
      // Real-time revocation: when a cache entry is present, it is authoritative for that binding.
      // If both entries are absent we keep the verified JWT plan to avoid adding DB work to hot paths.
      plan = snapshotIsUsable(snapshot) ? strongestPlan(snapshot.plan, "starter") : "starter";
    }

    if (!hasPlanFeature(plan, feature)) {
      return c.json(
        { message: `Ova funkcionalnost nije dostupna na ${plan} planu.` },
        403,
      );
    }
    await next();
  });
