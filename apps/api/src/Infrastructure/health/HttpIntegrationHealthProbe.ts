import type {
  IIntegrationHealthProbe,
  IntegrationHealthComponent,
  IntegrationHealthExternalComponent,
} from "../../Domain/ports/IIntegrationHealthProbe";
import type { IObjectStore } from "../../Domain/ports/IObjectStore";

export interface IntegrationHealthProbeConfig {
  emailUrl: string;
  /** `null` while file storage is switched off or not configured. */
  objectStore: Pick<IObjectStore, "ping"> | null;
  pdfUrl: string;
  excelUrl: string;
  timeoutMs?: number;
}

type ProbeResponse = { ok: boolean; status: number; bodyStatus?: string };

export class HttpIntegrationHealthProbe implements IIntegrationHealthProbe {
  private readonly timeoutMs: number;

  constructor(private readonly config: IntegrationHealthProbeConfig) {
    this.timeoutMs = config.timeoutMs ?? 2_000;
  }

  check(component: IntegrationHealthExternalComponent): Promise<IntegrationHealthComponent> {
    if (component === "storage") return this.checkBucket();
    const baseUrl = {
      email: this.config.emailUrl,
      pdf: this.config.pdfUrl,
      excel: this.config.excelUrl,
    }[component];
    if (!baseUrl) {
      return Promise.resolve({ status: "unavailable", checkMode: component === "pdf" || component === "excel" ? "liveness" : "readiness", detailCode: "not_configured" });
    }

    if (component === "email") return this.checkReadiness(baseUrl);
    return this.checkLiveness(baseUrl);
  }

  private async checkBucket(): Promise<IntegrationHealthComponent> {
    if (!this.config.objectStore) return { status: "unavailable", checkMode: "readiness", detailCode: "not_configured" };
    try {
      await this.config.objectStore.ping(this.timeoutMs);
      return { status: "operational", checkMode: "readiness", detailCode: "provider_reachable" };
    } catch {
      return { status: "unavailable", checkMode: "readiness", detailCode: "provider_unreachable" };
    }
  }

  private async checkReadiness(baseUrl: string): Promise<IntegrationHealthComponent> {
    const ready = await this.request(`${baseUrl}/api/ready`);
    if (ready.ok && ready.bodyStatus === "ready") {
      return { status: "operational", checkMode: "readiness", detailCode: "smtp_reachable" };
    }
    // The mail service intentionally answers 503 with `status: "not_ready"`
    // when it is alive but SMTP is not.
    if (ready.bodyStatus === "not_ready") {
      return { status: "unavailable", checkMode: "readiness", detailCode: "smtp_unreachable" };
    }
    if (ready.ok) {
      return { status: "degraded", checkMode: "readiness", detailCode: "readiness_failed" };
    }

    if (ready.status === 404) {
      const liveness = await this.request(`${baseUrl}/api/health`);
      if (liveness.ok) return { status: "degraded", checkMode: "liveness", detailCode: "readiness_unavailable" };
    }

    return { status: "unavailable", checkMode: "readiness", detailCode: "service_unreachable" };
  }

  private async checkLiveness(baseUrl: string): Promise<IntegrationHealthComponent> {
    const result = await this.request(`${baseUrl}/api/health`);
    return result.ok
      ? { status: "operational", checkMode: "liveness", detailCode: "service_responding" }
      : { status: "unavailable", checkMode: "liveness", detailCode: "service_unreachable" };
  }

  private async request(url: string): Promise<ProbeResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      let bodyStatus: string | undefined;
      try {
        const body = await response.json() as { status?: string };
        bodyStatus = body.status;
      } catch {
        // Liveness responses are only required to be HTTP 200; readiness responses
        // use the optional body status to distinguish ready from not_ready.
      }
      return { ok: response.ok, status: response.status, bodyStatus };
    } catch {
      return { ok: false, status: 0 };
    } finally {
      clearTimeout(timer);
    }
  }
}
