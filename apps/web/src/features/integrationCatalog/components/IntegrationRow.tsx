import { useTranslation } from "react-i18next";
import { CalendarMonth, Database, FileText, HardDrive, Mail, StatusBadge } from "@tapizlabs/ui";
import type { IntegrationCatalogEntry, IntegrationCatalogProvider } from "@tapizlabs/sdk/integration-catalog";
import { formatDateTime } from "../../../utils/date";

const icons = { email: Mail, storage: HardDrive, pdf: FileText, excel: Database, calendar: CalendarMonth } as const;

const healthVariants = { operational: "active", degraded: "warning", unavailable: "danger" } as const;

/** One service: what it does, whether it is set up and whether it answers. */
export function IntegrationRow({ entry }: { entry: IntegrationCatalogEntry }) {
  const { t } = useTranslation("admin");
  const Icon = icons[entry.provider as IntegrationCatalogProvider];
  const health = healthVariants[entry.healthStatus as keyof typeof healthVariants] ?? "inactive";

  return (
    <li className="flex items-start gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--tapiz-bg-surface-muted) text-txt-2">
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-txt-1">{t(`integrationCatalog.providers.${entry.provider}.name`)}</p>
        <p className="text-xs text-txt-3">{t(`integrationCatalog.providers.${entry.provider}.description`)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <StatusBadge variant={health} label={t(`integrationCatalog.healthStates.${entry.healthStatus}`)} />
          {entry.configurationState === "not_configured" ? (
            <StatusBadge variant="warning" label={t(`integrationCatalog.configurationStates.${entry.configurationState}`)} />
          ) : null}
          {entry.lastErrorCode ? <span className="text-xs text-txt-3">{t(`integrationCatalog.errors.${entry.lastErrorCode}`)}</span> : null}
        </div>
        {entry.lastCheckedAt ? (
          <p className="mt-1 text-xs text-txt-3">{t("integrationCatalog.lastCheck", { value: formatDateTime(entry.lastCheckedAt) })}</p>
        ) : null}
      </div>
    </li>
  );
}
