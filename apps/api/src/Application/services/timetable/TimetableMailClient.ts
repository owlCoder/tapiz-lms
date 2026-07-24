export interface TimetableMailClientConfig {
  baseUrl: string;
  secret: string;
}

export type TimetableChangeNoticeKind = "approved" | "rejected";

/** Same `isEnabled()`/`AbortController`/`x-api-secret` shape as `ResourceBookingMailClient`. */
export class TimetableMailClient {
  constructor(private readonly config: TimetableMailClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async sendChangeNotice(
    to: string,
    kind: TimetableChangeNoticeKind,
    subjectName: string,
    changeType: string,
    decisionNote?: string,
  ): Promise<void> {
    if (!this.isEnabled()) return;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/mail/send-timetable-change-notice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          to,
          kind,
          subjectName,
          changeType,
          decisionNote: decisionNote ?? undefined,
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
