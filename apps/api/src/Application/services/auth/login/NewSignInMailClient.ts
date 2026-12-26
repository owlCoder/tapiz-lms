import { BRAND } from "../../../../shared/brand";
export interface NewSignInMailClientConfig {
  baseUrl: string;
  secret: string;
}

export interface NewSignInMailPayload {
  to: string;
  roleLabel: string;
  signedInAt: string;
  device: string | null;
  location: string | null;
  method: string | null;
}

/** Same `isEnabled()`/`AbortController`/`x-api-secret` shape as the other mail clients. */
export class NewSignInMailClient {
  constructor(private readonly config: NewSignInMailClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async sendNewSignIn(payload: NewSignInMailPayload): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    // Shorter than the 15s used by the batch mail clients: this runs on the login path, and a
    // slow mail service must not hold up the sign-in that triggered it.
    const timeout = setTimeout(() => ctrl.abort(), 8_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-new-sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({ ...payload, appName: BRAND.product }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Mail service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    } finally {
      clearTimeout(timeout);
    }
  }
}
