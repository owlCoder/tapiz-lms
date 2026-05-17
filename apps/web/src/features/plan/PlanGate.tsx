import type { ReactNode } from "react";
import { usePlan } from "./usePlan";
import { UpgradePrompt } from "./UpgradePrompt";
import type { FeatureKey } from "./planConfig";

interface Props {
  feature: FeatureKey;
  children: ReactNode;
  fallback?: ReactNode;
  silent?: boolean;
}

export function PlanGate({ feature, children, fallback, silent }: Props) {
  const { hasFeature } = usePlan();
  if (hasFeature(feature)) return <>{children}</>;
  if (silent) return null;
  return <>{fallback ?? <UpgradePrompt feature={feature} />}</>;
}
