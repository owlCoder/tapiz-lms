import { Navigate, Outlet } from "react-router-dom";
import { ErrorBoundary } from "@tapizlabs/ui";
import { useAuth } from "../../features/auth/hooks/useAuth";
import type { UserRole } from "../../types/UserRole";
import Layout from "../../shared/components/layout/UILayout";
import { AppErrorFallback } from "../AppErrorFallback";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

interface Props {
  requiredRole: UserRole;
}

export function ProtectedLayoutRoute({ requiredRole }: Props) {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <PageLoadingState />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== requiredRole) return <Navigate to="/403" replace />;

  return (
    <ErrorBoundary fallback={<AppErrorFallback />}>
      <Layout wide>
        <Outlet />
      </Layout>
    </ErrorBoundary>
  );
}
