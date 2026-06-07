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
  const { t } = useTranslation("landing");

  return (["starter", "pro", "institution"] as PlanType[]).map((type) => {
    const pricing = t(`pricing.plans.${type}`, { returnObjects: true }) as {
      name?: string;
      price?: string;
      period?: string;
      badge?: string;
      description?: string;
      features?: string[];
      cta?: string;
    };

    return {
      type,
      name: pricing.name ?? PLAN_LABELS[type],
      price: pricing.price ?? "",
      period: pricing.period || undefined,
      badge: pricing.badge || undefined,
      badgeColor: PLAN_META[type].badgeColor,
      accent: PLAN_ACCENTS[type],
      desc: pricing.description ?? "",
      features: pricing.features ?? [],
      cta: pricing.cta ?? "",
      ctaLink: PLAN_META[type].ctaLink,
      highlighted: PLAN_META[type].highlighted,
    };
  });
}
