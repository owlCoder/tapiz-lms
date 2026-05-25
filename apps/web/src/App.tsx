import { Suspense } from "react";
import { AppRoutes, MaintenanceGate, PageSkeleton } from "./app/routing";
import { DevEnvironmentBadge } from "./app/DevEnvironmentBadge";
import { ErrorBoundary } from "./shared/components/ui/feedback/ErrorBoundary";
import { LanguagePickerModal } from "./shared/components/ui/LanguagePickerModal";

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
        <DevEnvironmentBadge />
        <LanguagePickerModal />
        <MaintenanceGate>
          <AppRoutes />
        </MaintenanceGate>
      </Suspense>
    </ErrorBoundary>
  );
}
