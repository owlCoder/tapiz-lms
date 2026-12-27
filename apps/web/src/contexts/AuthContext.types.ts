import type { AuthUser } from "../models/auth/AuthUser";
import type { UserRole } from "../types/UserRole";

export type AuthContextType = {
  user: AuthUser | null;
  login: (token: string, role: UserRole, firstName: string, lastName: string, facultyLogoUrl?: string | null) => void;
  /** Signs out here at once; the promise settles when the server has closed the session. */
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
};
