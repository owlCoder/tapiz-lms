export type UserRole = "student" | "assistant" | "faculty_manager" | "super_admin";

export type PlanType = "starter" | "pro" | "institution";

export interface PlanLimits {
  maxSubjects: number;
  features: string[];
}

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  starter: {
    maxSubjects: 2,
    features: ["qr_attendance", "score_sheets", "pdf_export", "two_fa"],
  },
  pro: {
    maxSubjects: Infinity,
    features: [
      "qr_attendance", "score_sheets", "pdf_export", "two_fa",
      "analytics", "quizzes", "practical_activities", "forms",
      "absence_reports", "csv_export", "notifications", "posts", "materials",
      "documents",
    ],
  },
  institution: {
    maxSubjects: Infinity,
    features: ["*"],
  },
};

export type FeatureKey =
  | "qr_attendance" | "score_sheets" | "pdf_export" | "two_fa"
  | "analytics" | "quizzes" | "practical_activities" | "forms"
  | "absence_reports" | "csv_export" | "notifications" | "posts" | "materials"
  | "documents";

export interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
  plan: PlanType;
  planExpiresAt?: string | null;
  firstName: string;
  lastName: string;
  universityId: number | null;
  universityShortName: string | null;
  universityName?: string | null;
  facultyId: number | null;
  facultyShortName: string | null;
  facultyName?: string | null;
  departmentId: number | null;
  chairId: number | null;
  iat?: number;
  exp?: number;
}

export type AuthPayload = JwtPayload & {
  temp?: boolean;
};

export interface TwoFaEntry {
  code: string;
  id: number;
  role: "assistant" | "student" | "super_admin" | "faculty_manager";
}

/** Resolved user identity stored in Valkey alongside the 2FA code. */
export interface TwoFaIdentity {
  id: number;
  role: "assistant" | "student" | "super_admin" | "faculty_manager";
}

export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Laboratorijske vežbe"
  | "Konsultacije";
