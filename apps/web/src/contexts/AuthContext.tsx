import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import type { AuthUser } from "../models/AuthUser";
import type { UserRole } from "../types/UserRole";

interface JwtClaims {
  sub: number;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  exp: number;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (token: string, role: string, firstName: string, lastName: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const token = localStorage.getItem("token");
      const stored = localStorage.getItem("user");
      if (token && stored) {
        const decoded = jwtDecode<JwtClaims>(token);
        if (decoded.exp * 1000 > Date.now()) return JSON.parse(stored) as AuthUser;
      }
    } catch {}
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

  // Periodic token expiry check every 60s
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      const token = localStorage.getItem("token");
      if (!token) { logout(); return; }
      try {
        const decoded = jwtDecode<JwtClaims>(token);
        if (decoded.exp * 1000 < Date.now()) logout();
      } catch { logout(); }
    }, 60_000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
