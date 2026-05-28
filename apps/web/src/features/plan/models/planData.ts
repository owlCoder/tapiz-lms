import { useTranslation } from "react-i18next";
import { PLAN_ACCENTS, PLAN_LABELS, type PlanType } from "./planConfig";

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
  { type: "starter",     accent: PLAN_ACCENTS.starter,     badgeColor: "#378ADD", ctaLink: "/register",                      highlighted: false },
  { type: "pro",         accent: PLAN_ACCENTS.pro,         badgeColor: "#1D9E75", ctaLink: "/register",                      highlighted: true  },
  { type: "institution", accent: PLAN_ACCENTS.institution,                        ctaLink: "mailto:admin@example.com",    highlighted: false },
];

const PLAN_META: Record<PlanType, PlanMeta> = Object.fromEntries(
  PLAN_BASES.map((b) => [b.type, b])
) as Record<PlanType, PlanMeta>;

export function usePlanData(): PlanDef[] {
  const { t } = useTranslation("dashboard");

  return (["starter", "pro", "institution"] as PlanType[]).map((type) => ({
    type,
    name:      PLAN_LABELS[type],
    price:     t(`plan.${type}.price`),
    period:    t(`plan.${type}.period`) || undefined,
    badge:     t(`plan.${type}.badge`) || undefined,
    badgeColor: PLAN_META[type].badgeColor,
    accent:    PLAN_ACCENTS[type],
    desc:      t(`plan.${type}.desc`),
    features:  t(`plan.${type}.features`, { returnObjects: true }) as string[],
    cta:       t(`plan.${type}.cta`),
    ctaLink:   PLAN_META[type].ctaLink,
    highlighted: PLAN_META[type].highlighted,
  }));
}
