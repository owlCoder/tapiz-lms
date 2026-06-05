export type PlanType = "starter" | "pro" | "institution";

export const PLAN_TYPES: PlanType[] = ["starter", "pro", "institution"];

export type FeatureKey =
  | "qr_attendance" | "score_sheets" | "pdf_export" | "two_fa"
  | "analytics" | "quizzes" | "practical_activities" | "forms"
  | "absence_reports" | "csv_export" | "notifications" | "posts" | "materials"
  | "documents";

export const PLAN_FEATURES: Record<PlanType, string[]> = {
  starter: ["qr_attendance", "score_sheets", "pdf_export", "two_fa"],
  pro: ["*"],
  institution: ["*"],
};

export const PLAN_LABELS: Record<PlanType, string> = {
  starter: "Starter",
  pro: "Pro",
  institution: "Institucija",
};

export const PLAN_ACCENTS: Record<PlanType, string> = {
  starter: "#378ADD",
  pro: "var(--color-primary-300)",
  institution: "#534AB7",
};
