export const PLAN_OPTS = ["starter", "pro", "institution"] as const;

export type Plan = (typeof PLAN_OPTS)[number];

