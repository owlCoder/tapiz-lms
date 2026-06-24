// Context hook that exposes the current user, login, and logout.
import { createContext, useContext } from "react";
import type { AuthContextType } from "../../../contexts/AuthContext.types";

export const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
