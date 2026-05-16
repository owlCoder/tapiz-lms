import { ReactNode } from "react";

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
}

export interface NavGroup {
  key: string;
  label: string;
  icon: ReactNode;
  items: NavItem[];
}

export type NavEntry =
  | { kind: "item";  item: NavItem }
  | { kind: "group"; group: NavGroup };
