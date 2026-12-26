import { BRAND } from "../../../shared/brand";
export interface StorageQuotaAlertMailClientConfig {
  baseUrl: string;
  secret: string;
}

/** Same `isEnabled()`/`AbortController`/`x-api-secret` shape as `LicenseMailClient`. */
export class StorageQuotaAlertMailClient {
  constructor(private readonly config: StorageQuotaAlertMailClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async sendQuotaAlert(
    to: string,
    scopeLabel: string,
    usedPct: number,
    state: "warning" | "exceeded",
  ): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-storage-quota-alert`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({ to, scopeLabel, usedPct, state, appName: BRAND.product }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    } finally {
      clearTimeout(timeout);
    }
  }
}
