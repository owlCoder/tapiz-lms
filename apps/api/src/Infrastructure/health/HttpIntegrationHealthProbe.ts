import type {
  IIntegrationHealthProbe,
  IntegrationHealthComponent,
  IntegrationHealthExternalComponent,
} from "../../Domain/ports/IIntegrationHealthProbe";

export interface IntegrationHealthProbeConfig {
  emailUrl: string;
  storageUrl: string;
  pdfUrl: string;
  excelUrl: string;
  timeoutMs?: number;
}

type ProbeResponse = { ok: boolean; status: number; bodyStatus?: string };

const READY_DETAILS: Record<
  "email" | "storage",
  {
    ready: "smtp_reachable" | "provider_reachable";
    failed: "smtp_unreachable" | "provider_unreachable";
  }
> = {
  email: { ready: "smtp_reachable", failed: "smtp_unreachable" },
  storage: { ready: "provider_reachable", failed: "provider_unreachable" },
};

export class HttpIntegrationHealthProbe implements IIntegrationHealthProbe {
  private readonly timeoutMs: number;

  constructor(private readonly config: IntegrationHealthProbeConfig) {
    this.timeoutMs = config.timeoutMs ?? 2_000;
  }

  check(component: IntegrationHealthExternalComponent): Promise<IntegrationHealthComponent> {
    const baseUrl = {
      email: this.config.emailUrl,
      storage: this.config.storageUrl,
      pdf: this.config.pdfUrl,
      excel: this.config.excelUrl,
    }[component];
    if (!baseUrl) {
      return Promise.resolve({ status: "unavailable", checkMode: component === "pdf" || component === "excel" ? "liveness" : "readiness", detailCode: "not_configured" });
    }

    if (component === "email" || component === "storage") return this.checkReadiness(component, baseUrl);
    return this.checkLiveness(baseUrl);
  }

  private async checkReadiness(component: "email" | "storage", baseUrl: string): Promise<IntegrationHealthComponent> {
    const ready = await this.request(`${baseUrl}/api/ready`);
    if (ready.ok && ready.bodyStatus === "ready") {
      return { status: "operational", checkMode: "readiness", detailCode: READY_DETAILS[component].ready };
    }
    // Both integrations intentionally answer 503 with `status: "not_ready"`
    // when the service is alive but SMTP/provider readiness fails.
    if (ready.bodyStatus === "not_ready") {
      return { status: "unavailable", checkMode: "readiness", detailCode: READY_DETAILS[component].failed };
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
