import type { UserRole } from "../types/UserRole";

export interface AuthUser {
  token: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  sub?: number;
}
