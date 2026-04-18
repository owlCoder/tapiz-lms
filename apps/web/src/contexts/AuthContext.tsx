import { useState, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import type { AuthUser } from "../models/auth/AuthUser";
import type { UserRole } from "../types/UserRole";
import { AuthContext } from "../hooks/useAuth";

interface JwtClaims {
  sub: number;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  exp: number;
}

export interface AuthContextType {
  user: AuthUser | null;
  login: (token: string, role: string, firstName: string, lastName: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const token = localStorage.getItem("token");
      const stored = localStorage.getItem("user");
      if (token && stored) {
        const decoded = jwtDecode<JwtClaims>(token);
        if (decoded.exp * 1000 > Date.now()) return JSON.parse(stored) as AuthUser;
      }
    } catch { void 0; }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return null;
  });

  const login = (token: string, role: string, firstName: string, lastName: string) => {
    const decoded = jwtDecode<JwtClaims>(token);
    const authUser: AuthUser = { token, role: role as UserRole, firstName, lastName, sub: decoded.sub };
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(authUser));
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}
