import type { ReactNode } from "react";

export interface MegaMenuLink {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
  external?: boolean;
}

export interface MegaMenuColumn {
  id: string;
  heading: string;
  links: MegaMenuLink[];
}
