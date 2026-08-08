import type { PlanType } from "./plan/planCatalog";
export type UserRole = "student" | "assistant" | "faculty_manager" | "super_admin";

export type { FeatureKey, PlanLimits, PlanType } from "./plan/planCatalog";
export { FEATURE_KEYS, PLAN_LIMITS, PLAN_RANK, PLAN_TYPES, hasPlanFeature, isPlanType, isUnlimitedSubjectPlan } from "./plan/planCatalog";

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
  /** Opaque refresh-token family id. Present only on student/assistant access tokens. */
  sessionFamilyId?: string;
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
