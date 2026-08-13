import { useQuery } from "@tanstack/react-query";
import { systemService } from "@tapizlabs/sdk/system";
import type { HealthReadyData } from "../models";
import { qk } from "../../../shared/queryKeys";

const DATABASE_STATUSES = ["connected", "disconnected", "not_initialized", "error"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function mapHealthReady(value: unknown): HealthReadyData {
  if (!isRecord(value)) throw new Error("Invalid health response");
  const database = isRecord(value.database) ? value.database : {};
  const databaseStatus = DATABASE_STATUSES.includes(database.status as typeof DATABASE_STATUSES[number])
    ? database.status as HealthReadyData["database"]["status"]
    : "error";
  return {
    status: value.status === "healthy" ? "healthy" : "unhealthy",
    timestamp: typeof value.timestamp === "string" ? value.timestamp : "",
    uptime: typeof value.uptime === "number" ? value.uptime : 0,
    version: typeof value.version === "string" ? value.version : "unknown",
    database: {
      status: databaseStatus,
      latency_ms: typeof database.latency_ms === "number" ? database.latency_ms : null,
    },
  };
}

export function useHealthReadyQuery() {
  return useQuery({
    queryKey: qk.healthReady(),
    queryFn: () => systemService.getHealthReady().then((r) => mapHealthReady(r.data)),
    staleTime: 120_000,
    refetchInterval: 120_000,
    retry: false,
  });
}
