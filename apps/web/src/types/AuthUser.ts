import type { UserRole } from "./UserRole";

export interface AuthUser {
  token: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  sub?: number;
}
