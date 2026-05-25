import type { Assistant } from "@Domain/models/Assistant";
import type { FeatureKey, PlanType } from "@Domain/types";

export interface IPlanService {
  resolveEffectivePlan(assistant: Assistant): Promise<PlanType>;
  hasFeature(plan: PlanType, feature: FeatureKey): boolean;
  canCreateSubject(plan: PlanType, currentCount: number): boolean;
}
