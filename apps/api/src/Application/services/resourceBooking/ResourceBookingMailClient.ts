export interface ResourceBookingMailClientConfig {
  baseUrl: string;
  secret: string;
}

export type ResourceBookingNoticeKind = "rejected" | "cancelled" | "approved";

/** Same `isEnabled()`/`AbortController`/`x-api-secret` shape as `StorageQuotaAlertMailClient`/`LicenseMailClient`. */
export class ResourceBookingMailClient {
  constructor(private readonly config: ResourceBookingMailClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async sendNotice(
    to: string,
    kind: ResourceBookingNoticeKind,
    resourceName: string,
    startTime: Date,
    endTime: Date,
  ): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-resource-booking-notice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          to,
          kind,
          resourceName,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          appName: "Tapiz Labs",
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    } finally {
      clearTimeout(timeout);
    }
  }
}
