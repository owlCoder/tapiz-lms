import { Hono } from "hono";
import { FEATURE_KEYS, PLAN_TYPES, toPublicPlanCatalog } from "../../../Domain/plan/planCatalog";

export function createPlanRouter(): Hono {
  const r = new Hono();

  r.get("/catalog", (c) => c.json({
    plans: PLAN_TYPES,
    features: FEATURE_KEYS,
    limits: toPublicPlanCatalog(),
  }));

  return r;
}
