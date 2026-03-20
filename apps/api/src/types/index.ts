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
