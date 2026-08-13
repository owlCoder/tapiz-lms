import { createMiddleware } from "hono/factory";
import type { FeatureKey, PlanType } from "../../Domain/types";
import { PLAN_RANK } from "../../Domain/types";
import type { LicenseBoundType } from "../../Domain/models/License";
import { getLicenseSnapshots, snapshotIsUsable, strongestSnapshot } from "../../Infrastructure/cache/licenseCache";
import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";
import { DevHintByMessageCode, MessageCode, StatusByMessageCode } from "../../shared/errorCode";
import { sendError } from "./errorHandler";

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
      // Consequence (deliberate): `getLicenseSnapshots` also returns all-null when Valkey itself is
      // unreachable, so during a cache outage this gate falls back to the JWT plan and real-time
      // revocation degrades to the access-token TTL (JWT_EXPIRY, 8h by default). Availability is
      // preferred over immediate enforcement here — the alternative is a DB read on every gated
      // request, which the Aiven connection ceiling cannot absorb on hot paths.
      plan = snapshotIsUsable(snapshot) ? strongestPlan(snapshot.plan, "starter") : "starter";
    }

    const planDefService = c.get("planDefinitionService");
    const planDef = await planDefService.getPlanByName(plan);
    const features: string[] = planDef.ok && planDef.value ? planDef.value.features : [];
    const hasFeature = features.includes("*") || features.includes(feature);

    if (!hasFeature) {
      // Structured, locale-agnostic envelope like every other error path: clients localize on
      // `code` (+ `params.plan`); `message` stays an English dev hint for logs/Swagger.
      return sendError(
        c,
        {
          code: MessageCode.FEATURE_NOT_IN_PLAN,
          params: { plan, feature },
          message: DevHintByMessageCode.FEATURE_NOT_IN_PLAN,
        },
        StatusByMessageCode[MessageCode.FEATURE_NOT_IN_PLAN],
      );
    }
    await next();
  });
