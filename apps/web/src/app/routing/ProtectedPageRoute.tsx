import type { ReactNode } from "react";
import { ErrorBoundary } from "../../shared/components/ui/feedback/ErrorBoundary";
import ProtectedRoute from "../../features/auth/components/ProtectedRoute";

interface ProtectedPageRouteProps {
  requiredRole: "student" | "assistant" | "super_admin" | "faculty_manager";
  children: ReactNode;
}

export function ProtectedPageRoute({ requiredRole, children }: ProtectedPageRouteProps) {
  return (
    <ErrorBoundary>
      <ProtectedRoute requiredRole={requiredRole}>{children}</ProtectedRoute>
    </ErrorBoundary>
  );
}
