import { Panel, Server, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useHealthReadyQuery } from "../hooks/useHealthReadyQuery";

function formatUptime(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Whether the server and the database answer, and for how long they have. */
export function StatusPanel() {
  const { t } = useNamespace("dashboard");
  const { data: health, isError } = useHealthReadyQuery({ poll: true });
  const ok = !isError && health?.status === "healthy";
  const latency = health?.database?.status === "connected" ? health.database.latency_ms : null;
  const facts = [
    { label: t("statusBar.uptime"), value: health ? formatUptime(health.uptime) : "-" },
    { label: t("statusBar.api"), value: health ? `v${health.version}` : "-" },
    { label: t("statusBar.database"), value: latency != null ? `${latency} ms` : "-" },
  ];

  return (
    <Panel
      title={t("admin.sections.system")}
      icon={<Server size={16} />}
      action={
        <StatusBadge
          variant={ok ? "success" : "danger"}
          label={isError || !health ? t("statusBar.unavailable") : ok ? t("statusBar.allOk") : t("statusBar.issues")}
        />
      }
    >
      <dl className="grid grid-cols-3 gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
        {facts.map((fact) => (
          <div key={fact.label} className="min-w-0">
            <dt className="truncate text-xs text-txt-3">{fact.label}</dt>
            <dd className="truncate font-mono text-sm font-semibold tabular-nums text-txt-1">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
