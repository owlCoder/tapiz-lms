import type { IEmailService } from "../../Domain/ports/IEmailService";

export class HttpEmailService implements IEmailService {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.MAIL_SERVICE_URL ?? "https://evident-mail-service.vercel.app";
  }

  async send2FACode(email: string, code: string): Promise<void> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      await fetch(`${this.baseUrl}/api/mail/send-2fa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: email, code: code, appName: "Tapiz Labs" }),
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}
