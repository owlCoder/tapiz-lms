import type { AcademicCalendar } from "../../../Domain/models/AcademicCalendar";

export interface AcademicCalendarPdfClientConfig {
  baseUrl: string;
  secret: string;
}
export interface AcademicCalendarPdfBranding {
  facultyName: string;
  universityName?: string | null;
  facultyLogo?: string | null;
}

/** Server-to-server client for the shared PDF service's academic-calendar renderer. */
export class AcademicCalendarPdfClient {
  constructor(private readonly config: AcademicCalendarPdfClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async renderCalendar(
    calendar: AcademicCalendar,
    academicYear: string,
    branding: AcademicCalendarPdfBranding,
    locale: "sr" | "sr-Cyrl" | "en" | "fr" | "hu" = "sr-Cyrl",
  ): Promise<Uint8Array> {
    if (!this.isEnabled()) throw new Error("PDF service not configured");
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 30_000);
    try {
      const response = await fetch(
        `${this.config.baseUrl}/api/pdf/academic-calendar`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-secret": this.config.secret,
          },
          body: JSON.stringify({ academicYear, ...branding, locale, calendar }),
          signal: ctrl.signal,
        },
      );
      if (!response.ok)
        throw new Error(
          `PDF service error ${response.status}: ${(await response.text()).slice(0, 200)}`,
        );
      return new Uint8Array(await response.arrayBuffer());
    } finally {
      clearTimeout(timeout);
    }
  }
}
