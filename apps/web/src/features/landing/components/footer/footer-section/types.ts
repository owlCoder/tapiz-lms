import type { ReactNode } from "react";

export interface LegalDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export interface LegalDocumentProps {
  onClose: () => void;
}

export interface LegalSection {
  title: string;
  text: string;
}

export interface FooterIconProps {
  d: string | ReactNode;
  viewBox?: string;
}

export interface FooterLinkItem {
  label: string;
  icon: ReactNode;
  href?: string;
  to?: string;
}

export interface FooterNavColumn {
  heading: string;
  links: FooterLinkItem[];
}

export interface FooterNavColumnsProps {
  columns: FooterNavColumn[];
}

export interface FooterBottomBarProps {
  onPrivacyClick: () => void;
  onTermsClick: () => void;
}
