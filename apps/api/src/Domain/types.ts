import type { PlanType } from "./plan/planCatalog";
export type UserRole = "student" | "assistant" | "faculty_manager" | "super_admin";

/**
 * Roles that can hold a rotating refresh session. Students and assistants get one on every
 * sign-in; a super admin gets one only from the Android admin app (`x-tapiz-client:
 * android-admin`), so the web keeps its 8-hour staff sessions without silent refresh.
 */
export type SessionRefreshRole = "student" | "assistant" | "super_admin";

/** `clientName` the auth routes derive from `x-tapiz-client: android-admin`. */
export const ANDROID_ADMIN_CLIENT = "Android admin app";

export function isSessionRefreshRole(role: string): role is SessionRefreshRole {
  return role === "student" || role === "assistant" || role === "super_admin";
}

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
