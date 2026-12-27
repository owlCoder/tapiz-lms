export type UserRole = "student" | "assistant" | "faculty_manager" | "super_admin";

/**
 * Roles that can hold a rotating refresh session. Students and assistants get one on every
 * sign-in. Staff get one only where the token is not exposed to scripts (the web app's httpOnly
 * cookie, for one working day) or from the Android admin app (`x-tapiz-client: android-admin`).
 */
export type SessionRefreshRole = "student" | "assistant" | "faculty_manager" | "super_admin";

/** `clientName` the auth routes derive from `x-tapiz-client: android-admin`. */
export const ANDROID_ADMIN_CLIENT = "Android admin app";

export function isSessionRefreshRole(role: string): role is SessionRefreshRole {
  return role === "student" || role === "assistant" || role === "faculty_manager" || role === "super_admin";
}


export interface JwtPayload {
  /** Set on the web app's access tokens, which may only be renewed through its cookie. */
  web?: boolean;
  sub: number;
  email: string;
  role: UserRole;
  /** Always the top tier. Nothing here reads it; the released Android app unlocks its screens by it. */
  plan: "institution";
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
