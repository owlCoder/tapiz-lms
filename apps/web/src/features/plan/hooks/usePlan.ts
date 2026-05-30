import { useAuth } from "../../auth/hooks/useAuth";
import { PLAN_FEATURES, type FeatureKey, type PlanType } from "../models/planConfig";

export function usePlan() {
  const { user } = useAuth();
  const plan: PlanType = user?.plan ?? "starter";

  const hasFeature = (feature: FeatureKey): boolean => {
    const features = PLAN_FEATURES[plan];
    return features.includes("*") || features.includes(feature);
  };

  return {
    plan,
    hasFeature,
    isPro: plan === "pro" || plan === "institution",
    isStarter: plan === "starter",
    isInstitution: plan === "institution",
  };
}
