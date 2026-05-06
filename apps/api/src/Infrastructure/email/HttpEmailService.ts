import type { IEmailService, SessionSummaryData } from "../../Domain/ports/IEmailService";

export class HttpEmailService implements IEmailService {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.MAIL_SERVICE_URL ?? "";
  }

  async send2FACode(email: string, code: string): Promise<void> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      await fetch(`${this.baseUrl}/api/mail/send-2fa`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-secret": process.env.MAIL_SERVICE_SECRET ?? "",
        },
        body: JSON.stringify({ to: email, code: code, appName: "Tapiz Labs" }),
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async sendPasswordResetLink(email: string, resetLink: string): Promise<void> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      await fetch(`${this.baseUrl}/api/mail/send-reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-secret": process.env.MAIL_SERVICE_SECRET ?? "",
        },
        body: JSON.stringify({ to: email, link: resetLink, appName: "Tapiz Labs" }),
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async sendSessionSummary(email: string, data: SessionSummaryData): Promise<void> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      await fetch(`${this.baseUrl}/api/mail/send-session-summary`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-secret": process.env.MAIL_SERVICE_SECRET ?? "",
        },
        body: JSON.stringify({ to: email, appName: "Tapiz Labs", ...data }),
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}