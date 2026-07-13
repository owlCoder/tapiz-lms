import { useTranslation } from "react-i18next";
import { PLAN_ACCENTS, PLAN_LABELS, FALLBACK_PLAN_CATALOG, type PlanType } from "./planConfig";
import { usePlanCatalog } from "../hooks/usePlanCatalog";

function formatStorageBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1).replace(/\.0$/, "")} GB`;
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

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
  { type: "pro",         accent: PLAN_ACCENTS.pro,         badgeColor: "#1D9E75", ctaLink: "mailto:admin@example.com",   highlighted: true  },
  { type: "institution", accent: PLAN_ACCENTS.institution,                        ctaLink: "mailto:admin@example.com",    highlighted: false },
];

const PLAN_META: Record<PlanType, PlanMeta> = Object.fromEntries(
  PLAN_BASES.map((b) => [b.type, b])
) as Record<PlanType, PlanMeta>;

export function usePlanData(): PlanDef[] {
  const { t } = useTranslation("landing");
  const { data: catalog } = usePlanCatalog();
  const limits = catalog?.limits ?? FALLBACK_PLAN_CATALOG.limits;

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

    const storageBytes = limits[type]?.maxStorageBytes ?? null;
    const storageFeature = storageBytes != null
      ? t("pricing.storageFeature", { amount: formatStorageBytes(storageBytes) })
      : t("pricing.storageFeatureUnlimited");

    return {
      type,
      name: pricing.name ?? PLAN_LABELS[type],
      price: pricing.price ?? "",
      period: pricing.period || undefined,
      badge: pricing.badge || undefined,
      badgeColor: PLAN_META[type].badgeColor,
      accent: PLAN_ACCENTS[type],
      desc: pricing.description ?? "",
      features: [...(pricing.features ?? []), storageFeature],
      cta: pricing.cta ?? "",
      ctaLink: PLAN_META[type].ctaLink,
      highlighted: PLAN_META[type].highlighted,
    };
  });
}
