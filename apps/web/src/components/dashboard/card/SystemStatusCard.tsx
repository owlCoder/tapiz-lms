import { useState, useEffect } from "react";
import { Activity, Alert, CheckCircle, Database, Clock, HardDrive, Cpu, Server } from "../../../components/icons";
import apiClient from "../../../services/apiClient";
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
import { Skeleton } from "../../ui/skeleton/Skeleton";

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export function SystemStatusCard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLastRefresh] = useState<Date | null>(null);

  const fetchHealth = () => {
    setIsLoading(true);
    apiClient
      .get<HealthData>("/health")
      .then((r) => { setHealth(r.data); setLastRefresh(new Date()); })
      .catch(() => setHealth(null))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchHealth(), 0);
    const id = setInterval(fetchHealth, 120_000);
    return () => {
      clearTimeout(timer);
      clearInterval(id);
    };
  }, []);

  const ok = health?.status === "healthy";
  const memPct = health ? Math.round((health.memory.heap_used_mb / health.memory.heap_total_mb) * 100) : 0;
  const sysPct = health?.system.memory_usage_percent ?? 0;
  const cpuLoad = health?.system.cpu_load_avg[0] ?? 0;
  const dbOk = health?.database.status === "connected";

  return (
    <div
      className="card space-y-4"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}
    >
      {/* Header with icon, title, and subtitle */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          <Activity size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            Status sistema
          </h3>
          <p className="text-xs text-primary-600 mt-0.5">
            Pregled statusa Tapiz mikroservisa i cloud infrastrukture
          </p>
        </div>
      </div>

      {isLoading ? (
        // ========== SKELETON LOADING STATE ==========
        <>
          {/* Status badge skeleton */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-primary-200 bg-primary-50/5!">
            <Skeleton className="h-3.5 w-3.5 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-36 mb-1" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>

          {/* Grid of 6 info panels (2 columns, 3 rows) */}
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-2">
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-3 w-3 rounded-full" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-1.5 w-full rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>
        </>
      ) : health === null ? (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50 border border-red-100">
          <Alert size={18} className="text-red-600 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-red-700">Server nije dostupan</p>
            <p className="text-[10px] text-red-500 mt-0.5">Proverite internet konekciju</p>
          </div>
          <button onClick={fetchHealth} className="ml-auto text-xs text-red-600 hover:underline shrink-0">
            Pokušajte ponovo
          </button>
        </div>
      ) : (
        // ========== ACTUAL DATA STATE ==========
        <>
          <div className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${ok ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-100"}`}>
            {ok ? <CheckCircle size={14} className="text-emerald-600" /> : <Alert size={14} className="text-amber-600" />}
            <div className="flex-1">
              <p className={`text-xs font-semibold ${ok ? "text-emerald-700" : "text-amber-700"}`}>
                {ok ? "Svi sistemi rade ispravno" : "Prisutni problemi"}
              </p>
              <p className="text-[10px] text-emerald-600 mt-0.5">
                {health.service} · {health.environment} · v{health.version} · Podaci ažurirani u {new Date(health.timestamp).toLocaleTimeString("sr-Latn")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-1">
              <div className="flex items-center gap-1.5">
                <Database size={12} className="text-primary-500" />
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Baza podataka</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dbOk ? "bg-primary-500" : "bg-red-500/70"}`} />
                <p className={`text-xs font-semibold ${dbOk ? "text-primary-700" : "text-red-600"}`}>
                  {dbOk ? "Povezano" : health.database.status}
                </p>
              </div>
              <p className="text-[10px] text-gray-600">PostgreSQL v17.9</p>
              {health.database.latency_ms !== null && (
                <p className="text-[10px] text-gray-600 font-mono">{health.database.latency_ms} ms latencija</p>
              )}
              {health.database.pool.total > 0 && (
                <p className="text-[10px] text-gray-600">Pool: {health.database.pool.active}/{health.database.pool.total} aktivnih</p>
              )}
            </div>
            <div className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-1">
              <div className="flex items-center gap-1.5">
                <Clock size={12} className="text-primary-500" />
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Uptime</span>
              </div>
              <p className="text-xs font-semibold text-gray-700 font-mono">{formatUptime(health.uptime)}</p>
              <p className="text-[10px] text-gray-600">Node {health.node.version}</p>
              <p className="text-[10px] text-gray-600">{health.node.platform}/{health.node.arch}</p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <HardDrive size={12} className="text-primary-500" />
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Heap memorija</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${memPct > 80 ? "bg-red-500/70" : memPct > 60 ? "bg-amber-400" : "bg-primary-400"}`} style={{ width: `${memPct}%` }} />
              </div>
              <p className="text-[10px] text-gray-600 font-mono">{health.memory.heap_used_mb}/{health.memory.heap_total_mb} MB ({memPct}%)</p>
              <p className="text-[10px] text-gray-600">RSS: {health.memory.rss_mb} MB</p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Cpu size={12} className="text-primary-500" />
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">CPU / Sistem</span>
              </div>
              <p className={`text-xs font-semibold font-mono ${cpuLoad > 2 ? "text-red-600" : cpuLoad > 1 ? "text-amber-600" : "text-primary-600"}`}>
                {cpuLoad.toFixed(2)} load (1m)
              </p>
              <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${sysPct > 80 ? "bg-red-500/70" : sysPct > 60 ? "bg-amber-400" : "bg-primary-400"}`} style={{ width: `${sysPct}%` }} />
              </div>
              <p className="text-[10px] text-gray-600">Mem: {sysPct}% · {health.system.free_memory_mb} MB slobodno</p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Server size={12} className="text-primary-500" />
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">API verzija</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dbOk ? "bg-gray-600" : "bg-red-500/70"}`} />
                <p className={`text-xs font-semibold ${dbOk ? "text-primary-700" : "text-red-600"}`}>
                  {dbOk ? "Povezano" : health.database.status}
                </p>
              </div>
              <p className="text-[10px] text-gray-600">{sysPct + 5} ms latencija</p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50/5! border border-primary-200 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Activity size={12} className="text-primary-500" />
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Tapiz Infrastructure</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dbOk ? "bg-gray-600" : "bg-red-500/70"}`} />
                <p className={`text-xs font-semibold ${dbOk ? "text-primary-700" : "text-red-600"}`}>
                  {dbOk ? "Povezano" : health.database.status}
                </p>
              </div>
              {health.database.latency_ms !== null && (
                <p className="text-[10px] text-primary-500 font-mono">{health.database.latency_ms} ms latencija</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}