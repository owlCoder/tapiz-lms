import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { cacheKey } from "../../../shared/cacheKey";
import type {
  IIntegrationHealthProbe,
  IntegrationHealthComponent,
  IntegrationHealthDetailCode,
  IntegrationHealthExternalComponent,
} from "../../../Domain/ports/IIntegrationHealthProbe";

export interface SystemHealthSnapshot {
  overall: "operational" | "degraded" | "outage" | "unknown";
  checkedAt: string;
  staleAfterSeconds: number;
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

interface IntegrationHealthServiceDependencies {
  probe: IIntegrationHealthProbe;
  checkDatabase: () => Promise<void>;
  checkCache: () => Promise<boolean>;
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

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("health_check_timeout")), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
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

  private async createSnapshot(): Promise<SystemHealthSnapshot> {
    const timeoutMs = this.deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const [coreResults, externalResults] = await Promise.all([
      Promise.allSettled([
        withTimeout(this.deps.checkDatabase(), timeoutMs),
        withTimeout(this.deps.checkCache(), timeoutMs),
      ]),
      Promise.allSettled(
        EXTERNAL_COMPONENTS.map((component) => withTimeout(this.deps.probe.check(component), timeoutMs)),
      ),
    ]);

    const [databaseResult, cacheResult] = coreResults;
    const database: IntegrationHealthComponent = databaseResult.status === "fulfilled"
      ? { status: "operational", checkMode: "readiness", detailCode: "connected" }
      : unavailable("service_unreachable");
    const cache: IntegrationHealthComponent = cacheResult.status === "fulfilled"
      ? cacheResult.value
        ? { status: "operational", checkMode: "readiness", detailCode: "connected" }
        : { status: "degraded", checkMode: "readiness", detailCode: "db_fallback" }
      : { status: "degraded", checkMode: "readiness", detailCode: "db_fallback" };

    const external = Object.fromEntries(EXTERNAL_COMPONENTS.map((component, index) => {
      const result = externalResults[index];
      return [
        component,
        result.status === "fulfilled" ? result.value : unknown(),
      ];
    })) as Record<IntegrationHealthExternalComponent, IntegrationHealthComponent>;

    const components = {
      api: { status: "operational" as const, checkMode: "request" as const, detailCode: "responding" as const },
      database,
      cache,
      ...external,
      calendar: { status: "operational" as const, checkMode: "built_in" as const, detailCode: "local_ics_export" as const },
    };

    return {
      overall: this.getOverallStatus(components),
      checkedAt: (this.deps.now ?? (() => new Date()))().toISOString(),
      staleAfterSeconds: this.deps.staleAfterSeconds ?? DEFAULT_STALE_AFTER_SECONDS,
      components,
    };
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

