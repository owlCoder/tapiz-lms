import type {
  IEmailService,
  SessionSummaryData,
  StudentCredentialsBatchResult,
  StudentCredentialsRecipient,
  WeeklyDigestData,
} from "../../Domain/ports/IEmailService";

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

  private async post(path: string, body: unknown, timeoutMs = 15_000): Promise<Response> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), timeoutMs);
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
      return res;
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

  async sendStudentCredentialsBatch(
    recipients: StudentCredentialsRecipient[],
    loginUrl: string,
    facultyName?: string | null,
    logoUrl?: string | null,
  ): Promise<StudentCredentialsBatchResult> {
    // A full batch is sent over one SMTP connection, so it needs far more than the default 15s.
    const res = await this.post(
      "/api/mail/send-student-credentials-batch",
      { recipients, loginUrl, facultyName, appName: "Tapiz Labs", logoUrl },
      120_000,
    );
    const body = (await res.json().catch(() => null)) as StudentCredentialsBatchResult | null;
    // A malformed body must not read as "everything delivered".
    if (!body || typeof body.sent !== "number") {
      return { sent: 0, failed: recipients.map((r) => ({ to: r.to, error: "UNKNOWN" })) };
    }
    return { sent: body.sent, failed: Array.isArray(body.failed) ? body.failed : [] };
  }
}
