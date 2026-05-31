import type { ReactNode } from "react";

export type NavbarItem = {
  icon: ReactNode;
  label: string;
  href: string;
  desc?: string;
  external?: boolean;
};

export type NavbarTranslationFn = (key: string) => string;
