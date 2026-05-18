import type { Assistant } from "../../models/Assistant";
import type { FeatureKey, PlanType } from "../../types";

export interface IPlanService {
  resolveEffectivePlan(assistant: Assistant): Promise<PlanType>;
  hasFeature(plan: PlanType, feature: FeatureKey): boolean;
  canCreateSubject(plan: PlanType, currentCount: number): boolean;
}
