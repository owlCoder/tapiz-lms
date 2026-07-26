export const PLAN_TYPES = ["starter", "pro", "institution"] as const;
export type PlanType = (typeof PLAN_TYPES)[number];

export const FEATURE_KEYS = [
  "qr_attendance",
  "score_sheets",
  "pdf_export",
  "two_fa",
  "materials",
  "posts",
  "notifications",
  "analytics",
  "quizzes",
  "practical_activities",
  "forms",
  "csv_export",
  "documents",
  "decks",
  "absence_reports",
  "admin_panel",
  "sso",
  "sla",
  "mail",
  "boards_unlimited",
  "byos_storage",
  "api_keys",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];
export type PlanFeature = FeatureKey | "*";

export interface PlanLimits {
  maxSubjects: number;
  features: readonly PlanFeature[];
  /** Monthly list price in minor currency units (matches `billing` domain's `z.int()` minor-unit convention). */
  price: PlanPrice;
}

export interface PublicPlanLimits {
  maxSubjects: number | null;
  features: readonly PlanFeature[];
  price: PlanPrice;
}

/**
 * Static list price per plan — separate from the DB-backed `PlanDefinition` (super_admin-editable
 * feature/limit overrides via `/admin/plans`). No queryable per-faculty real price exists yet
 * (see `InvoiceService`, where unit prices are entered manually at invoice time); this is the
 * reference price the faculty-manager cost dashboard (`billingCostSummary`) reads against.
 */
export interface PlanPrice {
  amountMinor: number;
  currency: "RSD";
  period: "month";
}

export const PLAN_LIMITS = {
  starter: {
    maxSubjects: 2,
    features: [
      "qr_attendance",
      "score_sheets",
      "pdf_export",
      "two_fa",
      "materials",
      "posts",
    ],
    // Free tier: no subjects/attendance costs to recover at this scale.
    price: { amountMinor: 0, currency: "RSD", period: "month" },
  },
  pro: {
    // Capped (not unlimited): hosting costs scale with subjects; only the
    // institution plan is uncapped.
    maxSubjects: 10,
    features: [
      "qr_attendance",
      "score_sheets",
      "pdf_export",
      "two_fa",
      "materials",
      "posts",
      "notifications",
      "quizzes",
      "practical_activities",
      "mail",
      "boards_unlimited",
    ],
    // 4,990.00 RSD/month - mid-tier SaaS pricing for a department-sized faculty.
    price: { amountMinor: 499000, currency: "RSD", period: "month" },
  },
  institution: {
    maxSubjects: Number.POSITIVE_INFINITY,
    features: ["*"],
    // 19,990.00 RSD/month - uncapped subjects/features, priced for a whole institution.
    price: { amountMinor: 1999000, currency: "RSD", period: "month" },
  },
} as const satisfies Record<PlanType, PlanLimits>;

export const PLAN_RANK: Record<PlanType, number> = {
  starter: 0,
  pro: 1,
  institution: 2,
};

export const isPlanType = (value: string): value is PlanType =>
  (PLAN_TYPES as readonly string[]).includes(value);

export function hasPlanFeature(plan: PlanType, feature: FeatureKey): boolean {
  const features: readonly PlanFeature[] = PLAN_LIMITS[plan].features;
  return features.includes("*") || features.includes(feature);
}

export function isUnlimitedSubjectPlan(plan: PlanType): boolean {
  return !Number.isFinite(PLAN_LIMITS[plan].maxSubjects);
}

export function toPublicPlanCatalog(): Record<PlanType, PublicPlanLimits> {
  return Object.fromEntries(
    PLAN_TYPES.map((plan) => {
      const limits = PLAN_LIMITS[plan];
      return [
        plan,
        {
          maxSubjects: Number.isFinite(limits.maxSubjects) ? limits.maxSubjects : null,
          features: limits.features,
          price: limits.price,
        },
      ];
    }),
  ) as unknown as Record<PlanType, PublicPlanLimits>;
}
