export type PlanType = "starter" | "pro" | "institution";

export type FeatureKey =
  | "qr_attendance" | "score_sheets" | "pdf_export" | "two_fa"
  | "analytics" | "quizzes" | "practical_activities" | "forms"
  | "absence_reports" | "csv_export" | "notifications" | "posts" | "materials";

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
