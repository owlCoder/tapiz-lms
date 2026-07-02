import { planApi, planAdminApi } from "../../client/generatedApi";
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

  // Admin-only methods — delegate to the generated `PlanAdminApi` client (RouteContract
  // migration), unwrapping `.data` since these historically returned the bare DTO, not the
  // raw AxiosResponse (unlike `notificationService`'s pass-through convention).
  adminListPlans: async (): Promise<PlanDefinitionDto[]> =>
    planAdminApi.planAdminList().then((res) => res.data as PlanDefinitionDto[]),
  adminGetPlan: async (id: number): Promise<PlanDefinitionDto> =>
    planAdminApi.planAdminGet(id).then((res) => res.data as PlanDefinitionDto),
  adminUpdatePlan: async (id: number, payload: UpdatePlanDefinitionPayload): Promise<PlanDefinitionDto> =>
    planAdminApi.planAdminUpdate(id, payload).then((res) => res.data as PlanDefinitionDto),
  adminCreatePlan: async (payload: CreatePlanDefinitionPayload): Promise<PlanDefinitionDto> =>
    planAdminApi.planAdminCreate(payload as Parameters<typeof planAdminApi.planAdminCreate>[0]).then((res) => res.data as PlanDefinitionDto),
};
