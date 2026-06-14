import type { PlanType } from "./planConfig";

// UI display labels and color accents — kept separate from data model types/constants.

export const PLAN_LABELS: Record<PlanType, string> = {
  starter: "Starter",
  pro: "Pro",
  institution: "Campus",
};

export const PLAN_ACCENTS: Record<PlanType, string> = {
  starter: "#378ADD",
  pro: "var(--color-primary-300)",
  institution: "#534AB7",
};
