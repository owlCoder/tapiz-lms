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
}

export interface PublicPlanLimits {
  maxSubjects: number | null;
  features: readonly PlanFeature[];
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
  },
  institution: {
    maxSubjects: Number.POSITIVE_INFINITY,
    features: ["*"],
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
        },
      ];
    }),
  ) as unknown as Record<PlanType, PublicPlanLimits>;
}
