import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/hooks/useAuth";
import { FALLBACK_PLAN_CATALOG, type FeatureKey, type PlanType } from "../models/planConfig";
import { usePlanCatalog } from "./usePlanCatalog";
import { licenseService } from "@tapizlabs/sdk/license";
import type { EffectiveLicenseSnapshot } from "../../license/models/licenseModels";

export function usePlan() {
  const { user } = useAuth();
  const { data: catalog, isLoading: isCatalogLoading, isError: isCatalogError } = usePlanCatalog();
  const canResolveLicensePlan = Boolean(
    user
      && user.role !== "super_admin"
      && (user.facultyId || user.universityId),
  );
  const { data: licenseSnapshot } = useQuery({
    queryKey: ["license", "current"],
    queryFn: (): Promise<EffectiveLicenseSnapshot> => licenseService.current(),
    enabled: canResolveLicensePlan,
    staleTime: 60_000,
    retry: 1,
  });

  const plan: PlanType = licenseSnapshot?.plan ?? user?.plan ?? "starter";
  const activeCatalog = catalog ?? FALLBACK_PLAN_CATALOG;

  const hasFeature = (feature: FeatureKey): boolean => {
    // Super-admin has no institution/plan of its own - it must never be feature-gated
    // (same reasoning as AdminApiKeysPage.tsx's page-level bypass), otherwise every
    // requiredFeature nav item/PlanGate falls back to evaluating against "starter".
    if (user?.role === "super_admin") return true;
    const features = activeCatalog.limits[plan]?.features ?? FALLBACK_PLAN_CATALOG.limits.starter.features;
    return features.includes("*") || features.includes(feature);
  };

  return {
    plan,
    hasFeature,
    isPro: plan === "pro" || plan === "institution",
    isStarter: plan === "starter",
    isInstitution: plan === "institution",
    licenseSnapshot,
    catalog: activeCatalog,
    isCatalogLoading,
    isCatalogError,
  };
}
