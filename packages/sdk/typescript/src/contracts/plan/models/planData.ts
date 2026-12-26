import type { PlanType } from "./planConfig";
import { PLAN_ACCENTS } from "./planConfigDisplay";

export interface PlanDef {
  type: PlanType;
  name: string;
  price: string;
  period?: string;
  badge?: string;
  badgeColor?: string;
  accent: string;
  desc: string;
  features: string[];
  cta: string;
  ctaLink: string;
  highlighted: boolean;
}

export interface PlanMeta {
  type: PlanType;
  accent: string;
  badgeColor?: string;
  ctaLink: string;
  highlighted: boolean;
}

export const PLAN_BASES: PlanMeta[] = [
  { type: "starter", accent: PLAN_ACCENTS.starter, badgeColor: "#378ADD", ctaLink: "/register", highlighted: false },
  { type: "pro", accent: PLAN_ACCENTS.pro, badgeColor: "#1D9E75", ctaLink: "/register", highlighted: true },
  { type: "institution", accent: PLAN_ACCENTS.institution, ctaLink: "mailto:support@stative.nl", highlighted: false },
];
