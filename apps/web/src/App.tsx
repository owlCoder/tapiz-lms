import { Suspense } from "react";
import { LanguagePickerModal } from "./shared/components/ui/LanguagePickerModal";
import { ErrorBoundary } from "./shared/components/ui/feedback/ErrorBoundary";
import { env } from "./lib/env";
import { AppRoutes, MaintenanceGate, PageSkeleton } from "./app/routing";

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
        {env.VITE_DEV_ENV === "true" && (
          <div className="fixed bottom-3 right-3 z-50 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded shadow select-none pointer-events-none">
            DEV
          </div>
        )}
        <LanguagePickerModal />
        <MaintenanceGate>
          <AppRoutes />
        </MaintenanceGate>
      </Suspense>
    </ErrorBoundary>
  );
}
