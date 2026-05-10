export type UserRole = "student" | "assistant";

export interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  iat?: number;
  exp?: number;
}

export interface TwoFaEntry {
  code: string;
  id: number;
  role: "assistant" | "student";
}

export interface TwoFaIdentity {
  id: number;
  role: "assistant" | "student";
}

export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Labaratorijske vežbe"
  | "Konsultacije";

  /** Resolved user identity stored in Valkey alongside the 2FA code. */
export interface TwoFaIdentity {
  id: number;
  role: "assistant" | "student";
}