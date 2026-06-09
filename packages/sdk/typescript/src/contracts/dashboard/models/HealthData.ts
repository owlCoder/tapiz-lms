export type HealthData = {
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
};
