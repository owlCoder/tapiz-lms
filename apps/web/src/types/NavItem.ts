import { ReactNode } from "react";
import type { FeatureKey } from "../features/plan/planConfig";

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  requiredFeature?: FeatureKey;
  external?: boolean;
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
