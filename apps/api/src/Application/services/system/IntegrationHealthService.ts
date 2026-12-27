import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { cacheKey } from "../../../shared/cacheKey";
import { withTimeout } from "../../../shared/withTimeout";
import type {
  IIntegrationHealthProbe,
  IntegrationHealthComponent,
  IntegrationHealthDetailCode,
  IntegrationHealthExternalComponent,
} from "../../../Domain/ports/IIntegrationHealthProbe";
import type { HealthHistoryEntry, IHealthHistory } from "../../../Domain/ports/IHealthHistory";

export interface SystemHealthSnapshot {
  overall: "operational" | "degraded" | "outage" | "unknown";
  checkedAt: string;
  staleAfterSeconds: number;
  history?: HealthHistoryEntry[];
  components: {
    api: IntegrationHealthComponent;
    database: IntegrationHealthComponent;
    cache: IntegrationHealthComponent;
    email: IntegrationHealthComponent;
    storage: IntegrationHealthComponent;
    pdf: IntegrationHealthComponent;
    excel: IntegrationHealthComponent;
    calendar: IntegrationHealthComponent;
  };
}

export interface CoreHealthReadiness {
  database: { status: "connected" | "error"; latencyMs: number | null };
  cache: { status: "connected" | "error"; latencyMs: number | null };
}

interface IntegrationHealthServiceDependencies {
  probe: IIntegrationHealthProbe;
  checkDatabase: () => Promise<void>;
  checkCache: () => Promise<boolean>;
  history?: IHealthHistory;
  ttlSeconds?: number;
  staleAfterSeconds?: number;
  timeoutMs?: number;
  now?: () => Date;
}

const DEFAULT_TTL_SECONDS = 60;
const DEFAULT_STALE_AFTER_SECONDS = 180;
const DEFAULT_TIMEOUT_MS = 2_000;
const STATUS_CACHE_KEY = cacheKey("health", "status");
const EXTERNAL_COMPONENTS: IntegrationHealthExternalComponent[] = ["email", "storage", "pdf", "excel"];

function latency(latencyMs: number | null | undefined): { latencyMs?: number } {
  return latencyMs === null || latencyMs === undefined ? {} : { latencyMs };
}

function unavailable(detailCode: IntegrationHealthDetailCode): IntegrationHealthComponent {
  return { status: "unavailable", checkMode: "readiness", detailCode };
}

function unknown(detailCode: IntegrationHealthDetailCode = "probe_failed"): IntegrationHealthComponent {
  return { status: "unknown", checkMode: "readiness", detailCode };
}

export class IntegrationHealthService {
  private localSnapshot: { value: SystemHealthSnapshot; expiresAt: number } | null = null;
  private inFlight: Promise<SystemHealthSnapshot> | null = null;

  constructor(private readonly deps: IntegrationHealthServiceDependencies) {}

  async getSnapshot(): Promise<SystemHealthSnapshot> {
    const now = Date.now();
    if (this.localSnapshot && this.localSnapshot.expiresAt > now) return this.localSnapshot.value;
    if (this.inFlight) return this.inFlight;

    const ttlSeconds = this.deps.ttlSeconds ?? DEFAULT_TTL_SECONDS;
    this.inFlight = cacheWithFallback({
      key: STATUS_CACHE_KEY,
      ttlSeconds,
      fetch: () => this.createSnapshot(),
    })
      .then((snapshot) => {
        this.localSnapshot = { value: snapshot, expiresAt: Date.now() + ttlSeconds * 1000 };
        return snapshot;
      })
      .finally(() => {
        this.inFlight = null;
      });

    return this.inFlight;
  }

  async getCoreReadiness(): Promise<CoreHealthReadiness> {
    const timeoutMs = this.deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const [databaseResult, cacheResult] = await Promise.allSettled([
      this.measureCheck(() => this.deps.checkDatabase(), timeoutMs, "database health check"),
      this.measureCheck(() => this.deps.checkCache(), timeoutMs, "cache health check"),
    ]);

    return {
      database: databaseResult.status === "fulfilled"
        ? { status: "connected", latencyMs: databaseResult.value.latencyMs }
        : { status: "error", latencyMs: null },
      cache: cacheResult.status === "fulfilled" && cacheResult.value.result
        ? { status: "connected", latencyMs: cacheResult.value.latencyMs }
        : { status: "error", latencyMs: null },
    };
  }

  private async createSnapshot(): Promise<SystemHealthSnapshot> {
    const timeoutMs = this.deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const [core, externalResults] = await Promise.all([
      this.getCoreReadiness(),
      Promise.allSettled(
        EXTERNAL_COMPONENTS.map((component) => this.measureCheck(() => this.deps.probe.check(component), timeoutMs, `${component} health check`)),
      ),
    ]);

    const database: IntegrationHealthComponent = core.database.status === "connected"
      ? { status: "operational", checkMode: "readiness", detailCode: "connected", ...latency(core.database.latencyMs) }
      : unavailable("service_unreachable");
    const cache: IntegrationHealthComponent = core.cache.status === "connected"
      ? { status: "operational", checkMode: "readiness", detailCode: "connected", ...latency(core.cache.latencyMs) }
      : { status: "degraded", checkMode: "readiness", detailCode: "db_fallback" };

    const external = Object.fromEntries(EXTERNAL_COMPONENTS.map((component, index) => {
      const result = externalResults[index];
      return [
        component,
        result.status === "fulfilled" ? { ...result.value.result, ...latency(result.value.latencyMs) } : unknown(),
      ];
    })) as Record<IntegrationHealthExternalComponent, IntegrationHealthComponent>;

    const components = {
      api: { status: "operational" as const, checkMode: "request" as const, detailCode: "responding" as const },
      database,
      cache,
      ...external,
      calendar: { status: "operational" as const, checkMode: "built_in" as const, detailCode: "local_ics_export" as const },
    };

    const checkedAt = (this.deps.now ?? (() => new Date()))().toISOString();
    return {
      overall: this.getOverallStatus(components),
      checkedAt,
      staleAfterSeconds: this.deps.staleAfterSeconds ?? DEFAULT_STALE_AFTER_SECONDS,
      components,
      ...(this.deps.history ? { history: await this.recordCheck(this.deps.history, checkedAt, components) } : {}),
    };
  }

  private async recordCheck(
    history: IHealthHistory,
    checkedAt: string,
    components: SystemHealthSnapshot["components"],
  ): Promise<HealthHistoryEntry[]> {
    await history.append({
      checkedAt,
      components: Object.fromEntries(
        Object.entries(components).map(([name, { status, latencyMs }]) => [name, { status, ...latency(latencyMs) }]),
      ),
    });
    return history.read();
  }

  private async measureCheck<T>(
    check: () => Promise<T>,
    timeoutMs: number,
    label: string,
  ): Promise<{ result: T; latencyMs: number }> {
    const start = Date.now();
    const result = await withTimeout(check(), timeoutMs, label);
    return { result, latencyMs: Date.now() - start };
  }

  private getOverallStatus(components: SystemHealthSnapshot["components"]): SystemHealthSnapshot["overall"] {
    if (components.database.status === "unavailable") return "outage";

    const optionalComponents = [components.cache, components.email, components.storage, components.pdf, components.excel];
    if (optionalComponents.some((component) => component.status === "degraded" || component.status === "unavailable")) {
      return "degraded";
    }
    if (Object.values(components).some((component) => component.status === "unknown")) return "unknown";
    return "operational";
  }
}
