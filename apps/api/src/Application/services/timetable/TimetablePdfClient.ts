import type { TimetablePdfRow } from "../../../Domain/services/timetable/ITimetableService";

export interface TimetablePdfClientConfig {
  baseUrl: string;
  secret: string;
}

export interface RenderTimetableOptions {
  studyProgramLabel: string;
  semester: number;
  academicYear: string;
}

/** Server-to-server client to `tapiz-services/pdf` — renders a timetable version into PDF bytes. */
export class TimetablePdfClient {
  constructor(private readonly config: TimetablePdfClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async renderTimetable(rows: TimetablePdfRow[], options: RenderTimetableOptions): Promise<Uint8Array> {
    if (!this.isEnabled()) throw new Error("PDF service not configured");
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/pdf/timetable`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          studyProgramLabel: options.studyProgramLabel,
          semester: options.semester,
          academicYear: options.academicYear,
          rows,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        throw new Error(`PDF service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
      return new Uint8Array(await res.arrayBuffer());
    } finally {
      clearTimeout(timeout);
    }
  }
}
