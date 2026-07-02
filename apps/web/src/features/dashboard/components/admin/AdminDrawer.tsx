import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { X, Shield, Clock, Ban, Check, Database, Activity, HardDrive, Cpu, Server, Info, CheckCircle } from "@tapizlabs/ui";
import { useMaintenance } from "../../hooks/useMaintenance";
import { useHealthQuery } from "../../hooks/useHealthQuery";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { Skeleton } from "@tapizlabs/ui";

function pad(n: number) { return String(n).padStart(2, "0"); }

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

function DrawerSystemStatus() {
  const { t } = useTranslation("misc");
  const { data: health, isLoading, isError } = useHealthQuery();
  const queryClient = useQueryClient();

  const refetch = () => queryClient.invalidateQueries({ queryKey: qk.health() });

  const ok = health?.status === "healthy";
  const dbOk = health?.database.status === "connected";
  const memPct = health ? Math.round((health.memory.heap_used_mb / health.memory.heap_total_mb) * 100) : 0;
  const cpuLoad = health?.system.cpu_load_avg[0] ?? 0;
  const sysPct = health?.system.memory_usage_percent ?? 0;

  const cell = (icon: React.ReactNode, label: string, value: React.ReactNode, sub?: string) => (
    <div className="bg-ink-200 border border-border-hi py-1.5 px-3">
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-primary-300">{icon}</span>
        <span className="font-mono text-[9px] tracking-[.2em] uppercase text-txt-3">{label}</span>
      </div>
      <div className="font-mono text-[13px] font-semibold text-txt-1 leading-snug">{value}</div>
      {sub && <div className="font-mono text-[10px] text-txt-4 mt-1 leading-snug">{sub}</div>}
    </div>
  );

  return (
    <div className="p-5 flex flex-col gap-4">
      {isLoading ? (
        <>
          <Skeleton className="h-9 w-full" />
          <div className="grid grid-cols-2 gap-px bg-border">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-ink-200 border border-border-hi py-1.5 px-3">
                <Skeleton className="h-2.5 w-20 mb-2" />
                <Skeleton className="h-4 w-24 mb-1.5" />
                <Skeleton className="h-2 w-16" />
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className={`flex items-center gap-2.5 px-3 py-2.5 border-l-[3px] ${ok && !isError ? "border-good bg-[rgba(77,214,163,.10)] border-r border-t border-b border-r-border border-t-border border-b-border" : "border-warn bg-[rgba(255,122,77,.10)] border-r border-t border-b border-r-border border-t-border border-b-border"}`}>
            {ok && !isError
              ? <CheckCircle size={13} className="text-good shrink-0" />
              : <Info size={13} className="text-warn shrink-0" />}
            <span className={`font-mono text-[11px] font-semibold ${ok && !isError ? "text-good" : "text-warn"}`}>
              {isError || !health ? t("adminDrawer.serverUnavailable") : ok ? t("adminDrawer.allSystemsOk") : t("adminDrawer.issuesPresent")}
            </span>
            {(isError || !health) && (
              <button onClick={refetch} className="ml-auto font-mono text-[10px] text-primary-300 hover:underline">{t("adminDrawer.retry")}</button>
            )}
          </div>

          {health && (
            <div className="grid grid-cols-2 gap-px bg-border">
              {cell(<Database size={11} />, t("adminDrawer.database"),
                <span className={dbOk ? "text-good" : "text-warn"}>
                  {dbOk ? "PostgreSQL v17.9" : health.database.status}
                </span>,
                health.database.latency_ms !== null
                  ? `${health.database.latency_ms} ms · pool ${health.database.pool.active}/${health.database.pool.total}`
                  : undefined
              )}
              {cell(<Clock size={11} />, t("adminDrawer.uptime"),
                formatUptime(health.uptime),
                `${health.node.version} · ${health.node.platform}/${health.node.arch}`
              )}
              {cell(<HardDrive size={11} />, t("adminDrawer.heap"),
                <span className={memPct > 85 ? "text-warn" : "text-txt-1"}>
                  {health.memory.heap_used_mb} / {health.memory.heap_total_mb} MB
                  {memPct > 85 && <span className="text-warn ml-1">({memPct}%)</span>}
                </span>,
                `RSS ${health.memory.rss_mb} MB`
              )}
              {cell(<Cpu size={11} />, t("adminDrawer.cpu"),
                <span className={cpuLoad > 2 ? "text-warn" : cpuLoad > 1 ? "text-signal-400" : "text-primary-300"}>
                  {cpuLoad.toFixed(2)} load (1m)
                </span>,
                `mem ${sysPct}% · ${health.system.free_memory_mb} MB ${t("adminDrawer.freeMemory")}`
              )}
              {cell(<Server size={11} />, t("adminDrawer.api"),
                `v${health.version}`,
                `${sysPct + 5} ms ${t("adminDrawer.latency")}`
              )}
              {cell(<Activity size={11} />, t("adminDrawer.infrastructure"),
                <span className="text-good">{t("adminDrawer.operational")}</span>,
                health.database.latency_ms !== null ? `${health.database.latency_ms} ms ${t("adminDrawer.latency")}` : undefined
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DrawerMaintenance({ userId }: { userId: number }) {
  const { t } = useTranslation("misc");
  const { isActive, expiresAt, start, stop } = useMaintenance();
  const [duration, setDuration] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!isActive || !expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isActive, expiresAt]);

  const remM = Math.floor(remaining / 60_000);
  const remS = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="p-5 flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <div className={`w-14 h-14 shrink-0 flex items-center justify-center border ${isActive ? "border-warn/40 bg-warn/10 text-warn" : "border-border-hi bg-ink-300 text-primary-300"} relative`}>
          {isActive && <span className="absolute inset-0 border border-warn/40 tz-pulse" />}
          <Shield size={26} />
        </div>
        <div>
          <div className={`font-mono text-[9.5px] tracking-[.2em] uppercase mb-1 ${isActive ? "text-warn" : "text-primary-300"}`}>
            {isActive ? t("adminDrawer.maintenanceActiveTag") : t("adminDrawer.maintenanceInactiveTag")}
          </div>
          <div className="font-display text-[17px] font-semibold text-txt-1 leading-tight">
            {isActive ? t("shared.maintenanceActive") : t("shared.maintenanceInactive")}
          </div>
          <p className="font-mono text-[11px] text-txt-3 leading-relaxed mt-1.5">
            {isActive
              ? t("adminDrawer.maintenanceActiveDesc")
              : <>{t("adminDrawer.maintenanceInactiveDescPre")} {t("adminDrawer.maintenanceInactiveDescPage")}.</>}
          </p>
        </div>
      </div>

      {isActive ? (
        <>
          <div className="flex items-center gap-2.5 px-3 py-2.5 border border-warn/35 bg-warn/8">
            <Clock size={13} className="text-warn shrink-0" />
            <span className="font-mono text-[13px] font-semibold text-warn">
              {t("adminDrawer.remaining")}: {pad(remM)}:{pad(remS)}
            </span>
          </div>
          <button onClick={stop} className="btn-danger w-full justify-center gap-2 py-3">
            <Ban size={15} /> {t("adminDrawer.stopMaintenance")}
          </button>
        </>
      ) : confirm ? (
        <>
          <div className="bg-ink-300 border border-border-hi p-3 flex gap-2.5">
            <div className="w-0.5 self-stretch bg-warn shrink-0" />
            <p className="font-mono text-[11px] text-txt-2 leading-relaxed">
              {t("adminDrawer.confirmDuration")}{" "}
              <span className="text-warn font-semibold">{t("adminDrawer.confirmMinutes", { count: duration })}</span>. {t("adminDrawer.confirmLogoutWarning")}
            </p>
          </div>
          <div className="flex gap-2.5">
            <button onClick={() => { start(duration, userId); setConfirm(false); }} className="btn-primary flex-1 justify-center gap-2 py-2.5">
              <Check size={14} /> {t("adminDrawer.confirm")}
            </button>
            <button onClick={() => setConfirm(false)} className="btn-secondary flex-1 justify-center gap-2 py-2.5">
              <X size={14} /> {t("adminDrawer.cancel")}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{t("adminDrawer.durationLabel")}</span>
              <span className="font-mono text-[13px] font-semibold text-primary-300">{t("adminDrawer.durationValue", { count: duration })}</span>
            </div>
            <input
              type="range" min={1} max={60} value={duration}
              onChange={e => setDuration(Number(e.target.value))}
              className="w-full h-0.5 cursor-pointer accent-primary-300"
            />
            <div className="flex justify-between">
              <span className="font-mono text-[9px] text-txt-4">{t("adminDrawer.durationMin")}</span>
              <span className="font-mono text-[9px] text-txt-4">{t("adminDrawer.durationMax")}</span>
            </div>
          </div>
          <button onClick={() => setConfirm(true)} className="btn-primary w-full justify-center gap-2 py-3">
            <Shield size={15} /> {t("adminDrawer.startMaintenance")}
          </button>
        </>
      )}
    </div>
  );
}

interface AdminDrawerProps {
  open: boolean;
  onClose: () => void;
  userId: number;
}

export function AdminDrawer({ open, onClose, userId }: AdminDrawerProps) {
  const { t } = useTranslation("misc");

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="fixed top-0 right-0 z-50 h-full w-full lg:w-130 bg-ink-100 border-l border-border flex flex-col">
        <header className="flex items-start justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <div className="font-mono text-[9.5px] tracking-[.2em] uppercase text-txt-3 mb-0.5">{t("adminDrawer.header")}</div>
            <div className="font-display text-[19px] font-semibold text-txt-1">{t("adminDrawer.title")}</div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-txt-3 hover:text-txt-1 hover:bg-ink-300 border border-border transition-colors mt-0.5 shrink-0"
          >
            <X size={14} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto flex flex-col">
          <DrawerSystemStatus />
          <div className="border-t border-border">
            <DrawerMaintenance userId={userId} />
          </div>
        </div>
      </aside>
    </>
  );
}
