// Guards a route by role; redirects to /login if unauthenticated or wrong role.
import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { UserRole } from "../../../types/UserRole";
import { useAuth } from "../../../features/auth/hooks/useAuth";

interface Props {
  children: ReactNode;
  requiredRole: UserRole;
}

function roleHome(role: string | undefined): string {
  if (role === "assistant") return "/assistant";
  if (role === "super_admin") return "/super-admin";
  if (role === "faculty_manager") return "/faculty-manager";
  return "/dashboard";
}

export default function ProtectedRoute({ children, requiredRole }: Props) {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== requiredRole) {
    return <Navigate to={roleHome(user?.role)} replace />;
  }
  return <>{children}</>;
}