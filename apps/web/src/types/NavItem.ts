import { ReactNode } from "react";
import type { FeatureKey } from "../features/plan/planConfig";

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  requiredFeature?: FeatureKey;
  external?: boolean;
  /**
   * Temporarily unavailable: the entry stays visible so the feature is still
   * discoverable, but it is not navigable. Distinct from `requiredFeature`,
   * which gates on the subscribed plan; `disabled` is about the feature not
   * being ready yet, regardless of plan.
   */
  disabled?: boolean;
}

export interface NavGroup {
  key: string;
  label: string;
  icon: ReactNode;
  items: NavItem[];
  requiredFeature?: FeatureKey;
}

export type NavEntry =
  | { kind: "item";  item: NavItem }
  | { kind: "group"; group: NavGroup };
