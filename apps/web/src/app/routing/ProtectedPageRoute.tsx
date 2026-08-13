import type { ReactNode } from "react";
import { ErrorBoundary } from "@tapizlabs/ui";
import ProtectedRoute from "../../features/auth/components/ProtectedRoute";
import type { UserRole } from "../../types/UserRole";
import { AppErrorFallback } from "../AppErrorFallback";

interface ProtectedPageRouteProps {
  requiredRole: UserRole;
  children: ReactNode;
}

export function ProtectedPageRoute({ requiredRole, children }: ProtectedPageRouteProps) {
  return (
    <ErrorBoundary fallback={<AppErrorFallback />}>
      <ProtectedRoute requiredRole={requiredRole}>{children}</ProtectedRoute>
    </ErrorBoundary>
  );
}
