import { useEffect, useState } from "react";
import {
  Activity, Database, Server, Clock, Alert,
  CheckCircle, RefreshCw, Cpu, HardDrive
} from "../icons";
import apiClient from "../../services/apiClient";
import { BaseModal } from "../ui/modals/BaseModal";

// Extended interface to match new backend data
interface HealthData {
  status: "healthy" | "unhealthy";
  timestamp: string;
  uptime: number;
  service: string;
  version: string;
  environment: string;
  node: {
    version: string;
    platform: string;
    arch: string;
  };
  database: {
    status: "connected" | "disconnected" | "not_initialized" | "error";
    latency_ms: number | null;
    pool: {
      total: number;
      active: number;
    };
  };
  memory: {
    rss_mb: number;
    heap_total_mb: number;
    heap_used_mb: number;
    external_mb: number;
  };
  system: {
    cpu_load_avg: number[];
    total_memory_mb: number;
    free_memory_mb: number;
    memory_usage_percent: number;
  };
}

interface StatusModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StatusModal({ isOpen, onClose }: StatusModalProps) {
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStatus = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const res = await apiClient.get<HealthData>("/health");
      setData(res.data);
      setError(null);
    } catch {
      setError("Nije moguće dohvatiti status sistema");
    } finally {
      setLoading(false);
      if (showRefresh) setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    // Run as async IIFE so all setState calls happen inside a promise
    // callback, not synchronously in the effect body.
    (async () => { await fetchStatus(); })();
  }, [isOpen]);

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${days}d ${hours}h ${minutes}m ${secs}s`;
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Status sistema" showCloseButton={true}>
      <div className="space-y-4">
        {loading ? (
          <div className="py-8 text-center text-gray-400">Učitavanje statusa sistema…</div>
        ) : error ? (
          <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700 text-center">
            {error} — <button onClick={() => fetchStatus(true)} className="underline">ponovo</button>
          </div>
        ) : data ? (
          <>
            {/* Main status indicator */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
              <div className="flex items-center gap-2">
                {data.status === "healthy" ? (
                  <CheckCircle size={18} className="text-emerald-600" />
                ) : (
                  <Alert size={18} className="text-red-600" />
                )}
                <span className="font-medium text-gray-700">
                  {data.status === "healthy" ? "Svi sistemi rade ispravno" : "Prisutni problemi"}
                </span>
              </div>
              <button
                onClick={() => fetchStatus(true)}
                disabled={refreshing}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <RefreshCw size={14} spinning={refreshing} />
              </button>
            </div>

            {/* Database */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Database size={14} />
                  <span>Baza podataka</span>
                </div>
                <div className="flex items-center gap-3">
                  {data.database.status === "connected" ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Povezano
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      {data.database.status}
                    </span>
                  )}
                  {data.database.latency_ms !== null && (
                    <span className="text-xs text-gray-500 font-mono">
                      {data.database.latency_ms} ms
                    </span>
                  )}
                </div>
              </div>
              {data.database.pool.total > 0 && (
                <div className="flex items-center justify-between text-xs text-gray-500 pl-6">
                  <span>Pool konekcije</span>
                  <span>{data.database.pool.active} / {data.database.pool.total} aktivne</span>
                </div>
              )}
            </div>

            {/* System resources */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2 text-gray-600 text-sm">
                <Cpu size={14} />
                <span>Opterećenje procesora (1/5/15 min)</span>
              </div>
              <div className="text-xs text-gray-600 font-mono pl-6">
                {data.system.cpu_load_avg.map((load, i) => (
                  <span key={i} className="mr-3">{load.toFixed(2)}</span>
                ))}
              </div>

              <div className="flex items-center gap-2 text-gray-600 text-sm mt-2">
                <HardDrive size={14} />
                <span>Memorija</span>
              </div>
              <div className="text-xs text-gray-600 pl-6">
                <div className="flex justify-between">
                  <span>RSS:</span>
                  <span>{data.memory.rss_mb} MB</span>
                </div>
                <div className="flex justify-between">
                  <span>Heap iskorišćeno / ukupno:</span>
                  <span>{data.memory.heap_used_mb} / {data.memory.heap_total_mb} MB</span>
                </div>
                <div className="flex justify-between">
                  <span>Sistemska memorija:</span>
                  <span>{data.system.memory_usage_percent}% iskorišćeno ({data.system.free_memory_mb} MB slobodno)</span>
                </div>
              </div>
            </div>

            {/* Uptime & version */}
            <div className="space-y-2 pt-1 border-t border-gray-100">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock size={14} />
                  <span>Uptime</span>
                </div>
                <span className="text-xs text-gray-600 font-mono">{formatUptime(data.uptime)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Server size={14} />
                  <span>API verzija</span>
                </div>
                <span className="text-xs text-gray-600 font-mono">{data.version}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Activity size={14} />
                  <span>Node.js</span>
                </div>
                <span className="text-xs text-gray-600 font-mono">{data.node.version}</span>
              </div>
            </div>

            {/* Last updated */}
            <div className="text-right text-xs text-gray-400 pt-2">
              Poslednje ažuriranje: {new Date(data.timestamp).toLocaleTimeString()}
            </div>
          </>
        ) : null}
      </div>
    </BaseModal>
  );
}