import { useTranslation } from "react-i18next";
import { APP_VERSION, VISIBLE_SERVICES } from "./app-info-card/constants";
import {
  AppIdentityPanel,
  AppInfoHeader,
  ServiceStatusPanel,
  useAppStatus,
  type ServiceStatus,
  type StatusConfigMap,
} from "./app-info-card";

export function AppInfoCard() {
  const { t } = useTranslation("dashboard");
  const statusConfig: StatusConfigMap = {
    operational: { label: t("appInfo.svcOperational"), color: "text-good", dot: "bg-good" },
    degraded: { label: t("appInfo.svcDegraded"), color: "text-warn", dot: "bg-warn" },
    outage: { label: t("appInfo.svcOutage"), color: "text-bad", dot: "bg-bad" },
  };
  const status = useAppStatus();
  const visibleServices = status?.services.filter((service) => VISIBLE_SERVICES.includes(service.name)) ?? [];
  const allOk = visibleServices.length > 0 && visibleServices.every((service) => service.status === "operational");
  const anyDown = visibleServices.some((service) => service.status === "outage");
  const overallStatus: ServiceStatus = anyDown ? "outage" : allOk ? "operational" : status ? "degraded" : "operational";

  return (
    <div className="border border-border bg-ink-200">
      <AppInfoHeader
        allOk={allOk}
        anyDown={anyDown}
        overallConfig={statusConfig[overallStatus]}
        overallStatus={overallStatus}
        status={status}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border">
        <ServiceStatusPanel status={status} statusConfig={statusConfig} visibleServices={visibleServices} />
        <AppIdentityPanel version={APP_VERSION} />
      </div>
    </div>
  );
}
