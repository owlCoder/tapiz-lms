import { Clock, Server, Database, Cpu } from "@tapizlabs/ui";
import { useHealthReadyQuery } from "../../hooks/useHealthReadyQuery";
import { useNamespace } from "../../../../i18n/useNamespace";

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function StatusBar() {
  const { t } = useNamespace('dashboard');
  const { data: health, isError } = useHealthReadyQuery({ poll: true });

  const ok = !isError && health?.status === "healthy";
  const dbOk = health?.database?.status === "connected";

  const pills = [
    { icon: <Clock size={13} />, label: t("statusBar.uptime"), value: health ? formatUptime(health.uptime) : "-" },
    { icon: <Server size={13} />, label: t("statusBar.api"), value: health ? `v${health.version}` : "-" },
    { icon: <Database size={13} />, label: t("statusBar.database"), value: health && dbOk && health.database.latency_ms !== null ? `${health.database.latency_ms}ms` : "-" },
    { icon: <Cpu size={13} />, label: t("statusBar.infrastructure"), value: t("statusBar.operational"), cls: ok ? "text-good" : "text-warn" },
  ];

  return (
    <div className="flex flex-wrap items-stretch gap-0 overflow-hidden rounded-xl border border-border/70 bg-ink-200 text-xs shadow-sm">
      <div className="flex items-center gap-2.5 border-r border-border/70 px-4 py-3">
        <span className="relative grid h-6 w-6 shrink-0 place-items-center">
          <span className={`absolute h-2.5 w-2.5 rounded-full ${ok ? "bg-good/25" : "bg-warn/25"} ${ok ? "tz-pulse" : ""}`} />
          <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-good" : "bg-warn"}`} />
        </span>
        <span className={`font-semibold ${ok ? "text-good" : "text-warn"}`}>
          {isError || !health ? t("statusBar.unavailable") : ok ? t("statusBar.allOk") : t("statusBar.issues")}
        </span>
      </div>
      <div className="flex-1" />
      <div className="flex flex-wrap">
        {pills.map(({ icon, label, value, cls = "text-txt-1" }) => (
          <div key={label} className="flex items-center gap-2.5 border-l border-border/70 px-4 py-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-border/70 bg-ink-300/35 text-txt-3">
              {icon}
            </span>
            <div className="flex flex-col">
              <span className="mb-0.5 text-2xs font-semibold text-txt-4">{label}</span>
              <span className={`font-semibold ${cls}`}>{value}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

