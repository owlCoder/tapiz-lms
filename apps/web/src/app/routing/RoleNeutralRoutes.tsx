import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { ErrorBoundary } from "@tapizlabs/ui";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { STAFF_ROLES } from "../../types/UserRole";
import type { UserRole } from "../../types/UserRole";
import Layout from "../../shared/components/layout/UILayout";
import { AppErrorFallback } from "../AppErrorFallback";

const roleNeutralRoles = STAFF_ROLES;
const contentLibraryRoles: readonly UserRole[] = ["assistant", "student"];

export function ContentLibraryLayoutRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user || !contentLibraryRoles.includes(user.role)) return <Navigate to="/403" replace />;

  return (
    <ErrorBoundary fallback={<AppErrorFallback />}>
      <Layout wide>
        <Outlet />
      </Layout>
    </ErrorBoundary>
  );
}

export function RoleNeutralLayoutRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user || !roleNeutralRoles.includes(user.role)) return <Navigate to="/403" replace />;

  return (
    <ErrorBoundary fallback={<AppErrorFallback />}>
      <Layout wide>
        <Outlet />
      </Layout>
    </ErrorBoundary>
  );
}

export function RoleAwarePage({ views }: { views: Partial<Record<UserRole, ReactNode>> }) {
  const { user } = useAuth();
  const view = user?.role ? views[user.role] : undefined;
  return view ?? <Navigate to="/403" replace />;
}
