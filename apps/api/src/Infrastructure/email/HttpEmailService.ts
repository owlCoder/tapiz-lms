import type { IEmailService, SessionSummaryData, WeeklyDigestData } from "../../Domain/ports/IEmailService";

export interface EmailServiceConfig {
  baseUrl: string;
  secret: string;
}

export class HttpEmailService implements IEmailService {
  constructor(private readonly config: EmailServiceConfig) {}

  private get headers(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      "x-api-secret": this.config.secret,
    };
  }

  private async post(path: string, body: unknown): Promise<void> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}${path}`, {
        method: "POST",
        headers: this.headers,
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Mail service error ${res.status}: ${text.slice(0, 200)}`);
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  async send2FACode(email: string, code: string): Promise<void> {
    await this.post("/api/mail/send-2fa", { to: email, code, appName: "Tapiz Labs" });
  }

  async sendPasswordResetLink(email: string, resetLink: string, logoUrl?: string | null): Promise<void> {
    await this.post("/api/mail/send-reset-password", { to: email, link: resetLink, appName: "Tapiz Labs", logoUrl });
  }

  async sendSessionSummary(email: string, data: SessionSummaryData): Promise<void> {
    await this.post("/api/mail/send-session-summary", { to: email, appName: "Tapiz Labs", ...data });
  }

  async sendWeeklyDigest(email: string, data: WeeklyDigestData): Promise<void> {
    await this.post("/api/mail/send-weekly-digest", { to: email, appName: "Tapiz Labs", ...data });
  }
}
