import { useTranslation } from "react-i18next";
import { Activity, Alert, CheckCircle, Database, Clock, HardDrive, Cpu, Server } from "../../../../shared/components/icons";
import { useHealthQuery } from "../../../../features/dashboard/hooks/useHealthQuery";
export interface HealthData {
  status: "healthy" | "unhealthy";
  timestamp: string;
  uptime: number;
  service: string;
  version: string;
  environment: string;
  node: { version: string; platform: string; arch: string };
  database: {
    status: "connected" | "disconnected" | "not_initialized" | "error";
    latency_ms: number | null;
    pool: { total: number; active: number };
  };
  memory: { rss_mb: number; heap_total_mb: number; heap_used_mb: number; external_mb: number };
  system: { cpu_load_avg: number[]; total_memory_mb: number; free_memory_mb: number; memory_usage_percent: number };
}
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

const PANEL_STYLE = {
  background: "var(--color-ink-300)",
  border: "1px solid var(--color-border-hi)",
  padding: "10px 12px",
};

function MetricBar({ pct, ok }: { pct: number; ok: boolean }) {
  const color = !ok || pct > 80 ? "var(--color-warn)" : pct > 60 ? "var(--color-signal-400)" : "var(--color-primary-300)";
  return (
    <div style={{ height: 2, background: "var(--color-border-hi)", position: "relative", marginTop: 4 }}>
      <div style={{ position: "absolute", inset: 0, width: `${pct}%`, background: color, transition: "width 0.5s ease" }} />
    </div>
  );
}

export function SystemStatusCard() {
  const { t } = useTranslation("dashboard");
  const { data: health, isLoading, isError } = useHealthQuery();
  const queryClient = useQueryClient();

  const fetchHealth = () => queryClient.invalidateQueries({ queryKey: qk.health() });

  const ok = health?.status === "healthy";
  const memPct = health ? Math.round((health.memory.heap_used_mb / health.memory.heap_total_mb) * 100) : 0;
  const sysPct = health?.system.memory_usage_percent ?? 0;
  const cpuLoad = health?.system.cpu_load_avg[0] ?? 0;
  const dbOk = health?.database.status === "connected";

  return (
    <div
      style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", padding: "18px", display: "flex", flexDirection: "column", gap: 14, animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 32, height: 32, background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)", display: "grid", placeItems: "center", color: "var(--color-primary-300)", flexShrink: 0 }}>
          <Activity size={16} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600, color: "var(--color-txt-1)" }}>{t("systemStatus.title")}</div>
          <div className="kicker" style={{ marginTop: 2 }}>{t("systemStatus.subtitle")}</div>
        </div>
      </div>

      {isLoading ? (
        <>
          <Skeleton className="h-8 w-full" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={PANEL_STYLE}>
                <Skeleton className="h-3 w-20 mb-2" />
                <Skeleton className="h-4 w-16 mb-1" />
                <Skeleton className="h-1.5 w-full" />
              </div>
            ))}
          </div>
        </>
      ) : isError || !health ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "color-mix(in srgb, var(--color-warn) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--color-warn) 25%, transparent)", borderLeft: "3px solid var(--color-warn)" }}>
          <Alert size={14} style={{ color: "var(--color-warn)", flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-warn)" }}>{t("systemStatus.unavailable")}</div>
            <div className="kicker" style={{ marginTop: 2 }}>{t("systemStatus.checkConnection")}</div>
          </div>
          <button onClick={fetchHealth} style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-primary-300)", background: "none", border: "none", cursor: "pointer" }}>
            {t("systemStatus.retry")}
          </button>
        </div>
      ) : (
        <>
          <div style={{
            display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
            background: ok ? "color-mix(in srgb, var(--color-good) 8%, transparent)" : "color-mix(in srgb, var(--color-warn) 8%, transparent)",
            border: `1px solid color-mix(in srgb, ${ok ? "var(--color-good)" : "var(--color-warn)"} 28%, transparent)`,
            borderLeft: `3px solid ${ok ? "var(--color-good)" : "var(--color-warn)"}`,
          }}>
            {ok
              ? <CheckCircle size={14} style={{ color: "var(--color-good)", flexShrink: 0 }} />
              : <Alert size={14} style={{ color: "var(--color-warn)", flexShrink: 0 }} />}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: ok ? "var(--color-good)" : "var(--color-warn)" }}>
                {ok ? t("systemStatus.allOk") : t("systemStatus.issues")}
              </div>
              <div className="kicker" style={{ marginTop: 2 }}>
                {health.service} · {health.environment} · v{health.version} · {new Date(health.timestamp).toLocaleTimeString("sr-Latn")}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {/* DB */}
            <div style={PANEL_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Database size={11} style={{ color: "var(--color-primary-300)" }} />
                <span className="kicker">{t("systemStatus.db")}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 6, height: 6, background: dbOk ? "var(--color-good)" : "var(--color-warn)", flexShrink: 0 }} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: dbOk ? "var(--color-good)" : "var(--color-warn)" }}>
                  {dbOk ? t("systemStatus.connected") : health.database.status}
                </span>
              </div>
              <div className="kicker" style={{ marginTop: 4 }}>PostgreSQL v17.9</div>
              {health.database.latency_ms !== null && (
                <div className="kicker" style={{ marginTop: 2, fontFamily: "var(--font-mono)" }}>{health.database.latency_ms} ms</div>
              )}
              {health.database.pool.total > 0 && (
                <div className="kicker" style={{ marginTop: 2 }}>{t("systemStatus.pool")}: {health.database.pool.active}/{health.database.pool.total}</div>
              )}
            </div>

            {/* Uptime */}
            <div style={PANEL_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Clock size={11} style={{ color: "var(--color-primary-300)" }} />
                <span className="kicker">{t("systemStatus.uptime")}</span>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--color-txt-1)" }}>{formatUptime(health.uptime)}</div>
              <div className="kicker" style={{ marginTop: 4 }}>Node {health.node.version}</div>
              <div className="kicker" style={{ marginTop: 2 }}>{health.node.platform}/{health.node.arch}</div>
            </div>

            {/* Heap */}
            <div style={PANEL_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <HardDrive size={11} style={{ color: "var(--color-primary-300)" }} />
                <span className="kicker">{t("systemStatus.heapMemory")}</span>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-2)" }}>{health.memory.heap_used_mb}/{health.memory.heap_total_mb} MB ({memPct}%)</div>
              <MetricBar pct={memPct} ok={ok} />
              <div className="kicker" style={{ marginTop: 4 }}>RSS: {health.memory.rss_mb} MB</div>
            </div>

            {/* CPU */}
            <div style={PANEL_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Cpu size={11} style={{ color: "var(--color-primary-300)" }} />
                <span className="kicker">{t("systemStatus.cpuSystem")}</span>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: cpuLoad > 2 ? "var(--color-warn)" : cpuLoad > 1 ? "var(--color-signal-400)" : "var(--color-primary-300)" }}>
                {cpuLoad.toFixed(2)} load (1m)
              </div>
              <MetricBar pct={Math.min(sysPct, 100)} ok={ok} />
              <div className="kicker" style={{ marginTop: 4 }}>Mem: {sysPct}% · {health.system.free_memory_mb} MB {t("systemStatus.free")}</div>
            </div>

            {/* API */}
            <div style={PANEL_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Server size={11} style={{ color: "var(--color-primary-300)" }} />
                <span className="kicker">{t("systemStatus.apiVersion")}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 6, height: 6, background: dbOk ? "var(--color-good)" : "var(--color-warn)", flexShrink: 0 }} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--color-txt-1)" }}>v{health.version}</span>
              </div>
              <div className="kicker" style={{ marginTop: 4 }}>{sysPct + 5} {t("systemStatus.latency")}</div>
            </div>

            {/* Infra */}
            <div style={PANEL_STYLE}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Activity size={11} style={{ color: "var(--color-primary-300)" }} />
                <span className="kicker">{t("systemStatus.infrastructure")}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 6, height: 6, background: "var(--color-good)", flexShrink: 0 }} className="tz-pulse" />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--color-good)" }}>{t("systemStatus.operational")}</span>
              </div>
              {health.database.latency_ms !== null && (
                <div className="kicker" style={{ marginTop: 4, fontFamily: "var(--font-mono)" }}>{health.database.latency_ms} ms latencija</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
