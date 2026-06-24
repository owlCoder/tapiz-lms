import apiClient from "../../client/apiClient";
import { planApi } from "../../client/generatedApi";
import { FALLBACK_PLAN_CATALOG, type PlanCatalog, type PlanDefinitionDto, type UpdatePlanDefinitionPayload, type CreatePlanDefinitionPayload } from "../../contracts/plan/models/planConfig";
import { PLAN_BASES } from "../../contracts/plan/models/planData";

export const planService = {
  getPlanCatalog: async (): Promise<PlanCatalog> =>
    planApi.planCatalog().then((res) => res.data as PlanCatalog),
  getFallbackPlanCatalog: () => FALLBACK_PLAN_CATALOG,
  getPlanTypes: () => FALLBACK_PLAN_CATALOG.plans,
  getPlanFeatures: () => ({
    starter: FALLBACK_PLAN_CATALOG.limits.starter.features,
    pro: FALLBACK_PLAN_CATALOG.limits.pro.features,
    institution: FALLBACK_PLAN_CATALOG.limits.institution.features,
  }),
  getPlanBases: () => PLAN_BASES,

  // Admin-only methods
  adminListPlans: async (): Promise<PlanDefinitionDto[]> =>
    apiClient.get<PlanDefinitionDto[]>("/admin/plans").then((res) => res.data),
  adminGetPlan: async (id: number): Promise<PlanDefinitionDto> =>
    apiClient.get<PlanDefinitionDto>(`/admin/plans/${id}`).then((res) => res.data),
  adminUpdatePlan: async (id: number, payload: UpdatePlanDefinitionPayload): Promise<PlanDefinitionDto> =>
    apiClient.put<PlanDefinitionDto>(`/admin/plans/${id}`, payload).then((res) => res.data),
  adminCreatePlan: async (payload: CreatePlanDefinitionPayload): Promise<PlanDefinitionDto> =>
    apiClient.post<PlanDefinitionDto>("/admin/plans", payload).then((res) => res.data),
};
