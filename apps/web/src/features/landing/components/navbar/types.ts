import type { ReactNode } from "react";

export type NavbarItem = {
  icon: ReactNode;
  label: string;
  href: string;
  desc?: string;
};

export type NavbarTranslationFn = (key: string) => string;
