import { Gear } from "../../../../shared/components/icons";
import { useHealthQuery } from "../../../../features/dashboard/hooks/useHealthQuery";
import { useNamespace } from "../../../../i18n/useNamespace";

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

interface StatusBarProps {
  onAdminOpen?: () => void;
}

export function StatusBar({ onAdminOpen }: StatusBarProps) {
  const { t } = useNamespace('dashboard');
  const { data: health, isError } = useHealthQuery();

  const ok = !isError && health?.status === "healthy";
  const dbOk = health?.database?.status === "connected";

  const pills = [
    { label: t("statusBar.uptime"), value: health ? formatUptime(health.uptime) : "—" },
    { label: t("statusBar.api"), value: health ? `v${health.version} · ${health.database?.latency_ms ?? "—"}ms` : "—" },
    { label: t("statusBar.database"), value: health ? (dbOk ? `pg ${health.node?.version?.startsWith("v") ? "17.9" : "17.9"}` : "—") : "—" },
    { label: t("statusBar.infrastructure"), value: t("statusBar.operational"), cls: ok ? "text-good" : "text-warn" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-0 border-y border-border bg-ink-100 text-[11px] font-mono">
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-border">
        <span className={`w-1.5 h-1.5 shrink-0 ${ok ? "bg-good tz-pulse" : "bg-warn"}`} />
        <span className={`tracking-[.06em] font-medium ${ok ? "text-good" : "text-warn"}`}>
          {isError || !health ? t("statusBar.unavailable") : ok ? t("statusBar.allOk") : t("statusBar.issues")}
        </span>
      </div>
      <div className="flex-1" />
      <div className="flex flex-wrap">
        {pills.map(({ label, value, cls = "text-txt-1" }) => (
          <div key={label} className="flex flex-col px-4 py-2.5 border-l border-border">
            <span className="text-[9px] tracking-[.2em] text-txt-4 uppercase mb-0.5">{label}</span>
            <span className={`font-semibold tracking-[.04em] ${cls}`}>{value}</span>
          </div>
        ))}
      </div>
      {onAdminOpen && (
        <button
          onClick={onAdminOpen}
          className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors tracking-[.08em] uppercase text-[10px] font-medium shrink-0"
        >
          <Gear size={12} />
          <span>{t("statusBar.adminPanel")}</span>
        </button>
      )}
    </div>
  );
}
