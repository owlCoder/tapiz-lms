import { useState, useEffect, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import type { AuthUser } from "../models/auth/AuthUser";
import type { UserRole } from "../types/UserRole";
import { AuthContext } from "../features/auth/hooks/useAuth";

interface JwtClaims {
  sub: number;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  exp: number;
  plan?: string;
  universityId?: number | null;
  universityShortName?: string | null;
  universityName?: string | null;
  facultyId?: number | null;
  facultyShortName?: string | null;
  facultyName?: string | null;
  departmentId?: number | null;
  chairId?: number | null;
  facultyLogoUrl?: string | null;
}

export interface AuthContextType {
  user: AuthUser | null;
  login: (token: string, role: string, firstName: string, lastName: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

function initAuthState(): AuthUser | null {
  try {
    const token = localStorage.getItem("token");
    const stored = localStorage.getItem("user");
    if (token && stored) {
      const decoded = jwtDecode<JwtClaims>(token);
      if (decoded.exp * 1000 > Date.now()) {
        return JSON.parse(stored) as AuthUser;
      }
    }
  } catch { void 0; }
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => initAuthState());
  // isLoading is always false — init is synchronous via lazy useState above.
  // It exists so consumers (HomeRedirect, ProtectedRoute) can guard
  // against future async init without further changes.
  const isLoading = false;

  const login = (token: string, role: string, firstName: string, lastName: string) => {
    const decoded = jwtDecode<JwtClaims>(token);
    const authUser: AuthUser = {
      token,
      role: role as UserRole,
      firstName,
      lastName,
      sub: decoded.sub,
      plan: (decoded.plan as AuthUser["plan"]) ?? "pro",
      universityId: decoded.universityId ?? null,
      universityShortName: decoded.universityShortName ?? null,
      universityName: decoded.universityName ?? null,
      facultyId: decoded.facultyId ?? null,
      facultyShortName: decoded.facultyShortName ?? null,
      facultyName: decoded.facultyName ?? null,
      departmentId: decoded.departmentId ?? null,
      chairId: decoded.chairId ?? null,
      facultyLogoUrl: decoded.facultyLogoUrl ?? null,
    };
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(authUser));
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  useEffect(() => {
    function checkExpiry() {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const { exp } = jwtDecode<{ exp: number }>(token);
        if (exp * 1000 <= Date.now()) logout();
      } catch {
        logout();
      }
    }

    const id = setInterval(checkExpiry, 60_000);
    const onVisible = () => { if (document.visibilityState === "visible") checkExpiry(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}