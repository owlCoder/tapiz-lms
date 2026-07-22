import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { AppRoutes, MaintenanceGate, OfflineGate } from "./app/routing";
import { DevEnvironmentBadge } from "./app/DevEnvironmentBadge";
import { AppErrorFallback } from "./app/AppErrorFallback";
import { MaintenanceScheduleBanner } from "./shared/components/layout/MaintenanceScheduleBanner";
import { ErrorBoundary, setConfirmDialogDefaults } from "@tapizlabs/ui";

export default function App() {
  // Keep ConfirmDialog's fallback labels in sync with the active language.
  const { t } = useTranslation("common");
  setConfirmDialogDefaults({
    confirmLabel: t("common.confirm"),
    cancelLabel: t("common.cancel"),
  });
  return (
    <ErrorBoundary fallback={<AppErrorFallback />}>
      <Suspense fallback={null}>
        <DevEnvironmentBadge />
        <OfflineGate>
          <MaintenanceScheduleBanner />
          <MaintenanceGate>
            <AppRoutes />
          </MaintenanceGate>
        </OfflineGate>
      </Suspense>
    </ErrorBoundary>
  );
}
