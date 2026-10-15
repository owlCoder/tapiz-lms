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
  /**
   * 1-based position in the phone bottom bar. When any item of a role's nav has a slot, the bar
   * shows exactly the slotted items (in slot order, max 4) instead of the first four entries.
   */
  mobileSlot?: number;
  /** Rendered as the raised accent action in the phone bottom bar; use for the single most frequent action. */
  mobileFeatured?: boolean;
  /** Shorter label for the phone bottom bar, where columns are narrow. */
  mobileLabel?: string;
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
