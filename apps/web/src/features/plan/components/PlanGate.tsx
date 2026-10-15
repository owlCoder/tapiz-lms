import type { ReactNode } from "react";
import { PageHeader } from "@tapizlabs/ui";
import { usePlan } from "../hooks/usePlan";
import { UpgradePrompt } from "./UpgradePrompt";
import type { FeatureKey } from "../models/planConfig";

interface PlanGateHeader {
  icon: ReactNode;
  title: string;
  subtitle?: string;
}

interface Props {
  feature: FeatureKey;
  children: ReactNode;
  fallback?: ReactNode;
  silent?: boolean;
  /**
   * The page's own header, shown above the upgrade screen while locked so a gated page keeps
   * the shared PageHeader composition. Page actions are deliberately left out: they cannot be
   * used until the feature is unlocked.
   */
  header?: PlanGateHeader;
}

export function PlanGate({ feature, children, fallback, silent, header }: Props) {
  const { hasFeature } = usePlan();
  if (hasFeature(feature)) return <>{children}</>;
  if (silent) return null;
  const locked = fallback ?? <UpgradePrompt feature={feature} />;
  if (!header) return <>{locked}</>;
  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader icon={header.icon} title={header.title} subtitle={header.subtitle} />
      {locked}
    </div>
  );
}
