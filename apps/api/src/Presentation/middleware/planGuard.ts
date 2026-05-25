import { createMiddleware } from "hono/factory";
import type { FeatureKey, PlanType } from "../../Domain/types";
import { PLAN_LIMITS } from "../../Domain/types";

function hasFeature(plan: PlanType, feature: FeatureKey): boolean {
  const limits = PLAN_LIMITS[plan];
  return limits.features.includes("*") || limits.features.includes(feature);
}

export const requireFeature = (feature: FeatureKey) =>
  createMiddleware(async (c, next) => {
    const user = c.get("user");
    if (!hasFeature(user.plan, feature)) {
      return c.json(
        {
          error: "PLAN_LIMIT_REACHED",
          message: `Ova funkcionalnost nije dostupna na ${user.plan} planu.`,
          upgradeRequired: true,
        },
        403,
      );
    }
    await next();
  });
