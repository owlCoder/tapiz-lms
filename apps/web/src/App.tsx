import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { AppRoutes, OfflineGate } from "./app/routing";
import { DevEnvironmentBadge } from "./app/DevEnvironmentBadge";
import { AppErrorFallback } from "./app/AppErrorFallback";
import { ErrorBoundary, setConfirmDialogDefaults } from "@tapizlabs/ui";
import { BootLoadingScreen } from "./app/BootLoadingScreen";
import { RouteSeoPolicy } from "./shared/components/seo/RouteSeoPolicy";
import { PageLoadingScope } from "./shared/components/ui/skeleton/PageLoadingScope";

export default function App() {
  // Keep ConfirmDialog's fallback labels in sync with the active language.
  const { t } = useTranslation("common");
  setConfirmDialogDefaults({
    confirmLabel: t("common.confirm"),
    cancelLabel: t("common.cancel"),
  });
  return (
    <ErrorBoundary fallback={<AppErrorFallback />}>
      <RouteSeoPolicy />
      <Suspense fallback={<BootLoadingScreen />}>
        <DevEnvironmentBadge />
        <OfflineGate>
          <PageLoadingScope>
            <AppRoutes />
          </PageLoadingScope>
        </OfflineGate>
      </Suspense>
    </ErrorBoundary>
  );
}
