import { useTranslation } from "react-i18next";
import { VISIBLE_SERVICES } from "./constants";
import { StatusDot } from "./StatusDot";
import type { ServiceStatusPanelProps } from "./types";
import { dateLocale } from "../../../../utils/date";

export function ServiceStatusPanel({ status, statusConfig, visibleServices }: ServiceStatusPanelProps) {
  const { t } = useTranslation("dashboard");

  return (
    <div className="bg-ink-200 p-4 flex flex-col">
      <div className="font-mono text-[9.5px] tracking-[.2em] uppercase text-txt-4 mb-3">
        {t("appInfo.servicesLabel")}
      </div>

      {status === null ? (
        <div className="flex flex-col gap-2.5 flex-1">
          {VISIBLE_SERVICES.map((name) => (
            <div key={name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-ink-400 animate-pulse shrink-0" />
                <span className="font-mono text-[11px] text-txt-4">{name}</span>
              </div>
              <span className="font-mono text-[10px] text-txt-4">-</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 flex-1">
          {visibleServices.map((service) => {
            const config = statusConfig[service.status];
            return (
              <div key={service.name} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <StatusDot status={service.status} dot={config.dot} />
                  <span className="font-mono text-[11px] text-txt-2 truncate">{service.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {service.latency !== null && (
                    <span className="font-mono text-[10px] text-txt-4 tabular-nums">{service.latency}ms</span>
                  )}
                  <span className={`font-mono text-[10px] font-semibold ${config.color}`}>{config.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {status && (
        <div className="mt-4 pt-3 border-t border-border font-mono text-[9.5px] text-txt-4">
          {t("appInfo.updated")} {new Date(status.updated_at).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}
        </div>
      )}
    </div>
  );
}
