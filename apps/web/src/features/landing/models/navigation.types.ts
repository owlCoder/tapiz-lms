import type { ReactNode } from "react";

export interface MegaMenuLink {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
  external?: boolean;
}
