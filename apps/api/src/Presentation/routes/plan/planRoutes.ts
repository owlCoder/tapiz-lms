import { Hono } from "hono";
import { FEATURE_KEYS } from "../../../Domain/plan/planCatalog";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { planCatalogContract, planContractManifest } from "../../contracts/plan/planContracts";
import { respond } from "../../contracts/respond";

export function createPlanRouter(planDefinitionService: IPlanDefinitionService): Hono {
  const r = new Hono();

  mountContractRouter(r, planContractManifest, {
    planCatalog: async (c) => {
      const result = await planDefinitionService.listPlans();
      if (!result.ok) return c.json({ message: result.error }, 500);
      const plans = result.value;
      const limits: Record<string, { maxSubjects: number | null; features: string[] }> = {};
      for (const p of plans) {
        limits[p.name] = { maxSubjects: p.maxSubjects, features: p.features };
      }
      return respond(c, planCatalogContract, 200, { plans: plans.map((p) => p.name), features: [...FEATURE_KEYS], limits });
    },
  });

  return r;
}
