export type PlanType = "starter" | "pro" | "institution";

export const PLAN_TYPES: PlanType[] = ["starter", "pro", "institution"];

export type FeatureKey =
  | "qr_attendance" | "score_sheets" | "pdf_export" | "two_fa"
  | "materials" | "posts" | "notifications" | "analytics" | "quizzes"
  | "practical_activities" | "forms" | "csv_export" | "documents" | "decks"
  | "absence_reports" | "admin_panel" | "sso" | "sla" | "mail"
  | "byos_storage" | "boards_unlimited" | "api_keys";

export type PlanFeature = FeatureKey | "*";

export interface PlanLimits {
  maxSubjects: number | null;
  maxStorageBytes: number | null;
  features: PlanFeature[];
}

export interface PlanCatalog {
  plans: PlanType[];
  features: FeatureKey[];
  limits: Record<PlanType, PlanLimits>;
}

export const FALLBACK_PLAN_CATALOG: PlanCatalog = {
  plans: PLAN_TYPES,
  features: [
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
    "byos_storage",
    "boards_unlimited",
    "api_keys",
  ],
  limits: {
    starter: {
      maxSubjects: 2,
      maxStorageBytes: 500 * 1024 * 1024,
      features: ["qr_attendance", "score_sheets", "pdf_export", "two_fa", "materials", "posts"],
    },
    pro: {
      maxSubjects: 10,
      maxStorageBytes: 2 * 1024 * 1024 * 1024,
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
      maxSubjects: null,
      maxStorageBytes: null,
      features: ["*"],
    },
  },
};

export const PLAN_LIMITS = FALLBACK_PLAN_CATALOG.limits;

export const PLAN_FEATURES: Record<PlanType, PlanFeature[]> = {
  starter: FALLBACK_PLAN_CATALOG.limits.starter.features,
  pro: FALLBACK_PLAN_CATALOG.limits.pro.features,
  institution: FALLBACK_PLAN_CATALOG.limits.institution.features,
};

export const PLAN_LABELS: Record<PlanType, string> = {
  starter: "Starter",
  pro: "Pro",
  institution: "Campus",
};

// Plan tone, not decoration: institutional/unlimited reads as a positive status (design
// guidelines, freemium section), Pro uses the accent, Starter stays neutral.
export const PLAN_ACCENTS: Record<PlanType, string> = {
  starter: "var(--color-txt-3)",
  pro: "var(--color-primary-300)",
  institution: "var(--color-good)",
};
