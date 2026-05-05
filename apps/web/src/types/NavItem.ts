import { ReactNode } from "react";

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  sectionHeader?: string;
  sectionKey?: string;
  sectionIcon?: ReactNode;
}
