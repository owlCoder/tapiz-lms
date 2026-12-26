import { BRAND } from "../../../shared/brand";
import type { License } from "../../../Domain/models/License";

export interface LicenseMailClientConfig {
  baseUrl: string;
  secret: string;
}

export class LicenseMailClient {
  constructor(private readonly config: LicenseMailClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async sendLicenseKey(to: string, license: License): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-license`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          to,
          key: license.key,
          plan: license.plan,
          expiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
          isTrial: license.isTrial,
          appName: BRAND.product,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    } finally {
      clearTimeout(timeout);
    }
  }

  async sendExpiryReminder(to: string, license: License, daysUntilExpiry: number): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-license-expiry-reminder`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          to,
          key: license.key,
          plan: license.plan,
          expiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
          daysUntilExpiry,
          appName: BRAND.product,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    } finally {
      clearTimeout(timeout);
    }
  }
}
