import apiClient from "../../services/apiClient";
import { FALLBACK_PLAN_CATALOG, type PlanCatalog } from "../../features/plan/models/planConfig";
import { PLAN_BASES } from "../../features/plan/models/planData";

export const planService = {
  getPlanCatalog: async (): Promise<PlanCatalog> =>
    apiClient.get<PlanCatalog>("/plans/catalog").then((res) => res.data),
  getFallbackPlanCatalog: () => FALLBACK_PLAN_CATALOG,
  getPlanTypes: () => FALLBACK_PLAN_CATALOG.plans,
  getPlanFeatures: () => ({
    starter: FALLBACK_PLAN_CATALOG.limits.starter.features,
    pro: FALLBACK_PLAN_CATALOG.limits.pro.features,
    institution: FALLBACK_PLAN_CATALOG.limits.institution.features,
  }),
  getPlanBases: () => PLAN_BASES,
};
