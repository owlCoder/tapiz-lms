import type { AuthUser } from "../models/auth/AuthUser";
import type { UserRole } from "../types/UserRole";

export type AuthContextType = {
  user: AuthUser | null;
  login: (token: string, role: UserRole, firstName: string, lastName: string, facultyLogoUrl?: string | null) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
};
