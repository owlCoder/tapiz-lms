import { useTranslation } from "react-i18next";
import { APP_VERSION } from "./app-info-card/constants";
import { AppIdentityPanel, AppInfoHeader, type StatusConfig } from "./app-info-card";
import { useHealthReadyQuery } from "../hooks";

export function AppInfoCard({ live = false }: { live?: boolean }) {
  const { t } = useTranslation("dashboard");
  const { data, isError } = useHealthReadyQuery({ poll: live });
  const healthy = !isError && data?.status === "healthy" && data?.database.status === "connected";

  const overallConfig: StatusConfig = healthy
    ? { label: t("appInfo.svcOperational"), color: "text-good", dot: "bg-good" }
    : { label: t("appInfo.svcOutage"), color: "text-warn", dot: "bg-warn" };

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm">
      <AppInfoHeader healthy={healthy} overallConfig={overallConfig} />
      <AppIdentityPanel version={APP_VERSION} />
    </div>
  );
}
