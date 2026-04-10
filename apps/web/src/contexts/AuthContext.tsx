import { useState, useEffect, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import type { AuthUser } from "../models/auth/AuthUser";
import type { UserRole } from "../types/UserRole";
import { AuthContext } from "../hooks/useAuth";
import apiClient from "../services/apiClient";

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
    } catch {
      //
    }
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

  // Periodic token check every 60s.
  // If the token is within 30 min of expiry, the apiClient request interceptor
  // will refresh it automatically. Here we only need to detect full expiry.
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(async () => {
      const token = localStorage.getItem("token");
      if (!token) { logout(); return; }

      try {
        const decoded = jwtDecode<JwtClaims>(token);
        const msLeft = decoded.exp * 1000 - Date.now();

        if (msLeft <= 0) {
          logout();
          return;
        }

        // Proactively refresh when < 30 min remain (matches apiClient threshold)
        if (msLeft < 30 * 60 * 1000) {
          const res = await apiClient.post<{
            token: string;
            role: string;
            firstName: string;
            lastName: string;
          }>("/auth/refresh");
          const { token: newToken, role, firstName, lastName } = res.data;
          login(newToken, role, firstName, lastName);
        }
      } catch {
        logout();
      }
    }, 60_000);

    return () => clearInterval(interval);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}
