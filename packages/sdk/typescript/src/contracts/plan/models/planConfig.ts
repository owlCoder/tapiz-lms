export type PlanType = "starter" | "pro" | "institution";

export const PLAN_TYPES: PlanType[] = ["starter", "pro", "institution"];

export type FeatureKey =
  | "qr_attendance" | "score_sheets" | "pdf_export" | "two_fa"
  | "materials" | "posts" | "notifications" | "analytics" | "quizzes"
  | "practical_activities" | "forms" | "csv_export" | "documents"
  | "absence_reports" | "admin_panel" | "sso" | "sla";

export type PlanFeature = FeatureKey | "*";

export interface PlanLimits {
  maxSubjects: number | null;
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
    "absence_reports",
    "admin_panel",
    "sso",
    "sla",
  ],
  limits: {
    starter: {
      maxSubjects: 2,
      features: ["qr_attendance", "score_sheets", "pdf_export", "two_fa", "materials", "posts"],
    },
    pro: {
      maxSubjects: null,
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
      ],
    },
    institution: {
      maxSubjects: null,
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

export const PLAN_ACCENTS: Record<PlanType, string> = {
  starter: "#378ADD",
  pro: "var(--color-primary-300)",
  institution: "#534AB7",
};

export interface PlanDefinitionDto {
  id: number;
  name: string;
  label: string;
  features: string[];
  maxSubjects: number | null;
  sortOrder: number;
}

export interface UpdatePlanDefinitionPayload {
  label?: string;
  features?: string[];
  maxSubjects?: number | null;
  sortOrder?: number;
}

export interface CreatePlanDefinitionPayload {
  name: string;
  label: string;
  features: string[];
  maxSubjects?: number | null;
  sortOrder?: number;
}
