import type { TimetablePdfRow, RoomOccupancyRoom } from "../../../Domain/services/timetable/ITimetableService";

export interface TimetablePdfClientConfig {
  baseUrl: string;
  secret: string;
}

/** Locales the PDF service can render a timetable in; `sr-Cyrl` is the default it falls back to. */
export type TimetablePdfLocale = "sr-Cyrl" | "sr-Latn" | "en" | "de" | "hu";

export interface RenderTimetableOptions {
  studyProgramLabel: string;
  semester: number;
  academicYear: string;
  locale?: TimetablePdfLocale;
}

export interface RenderRoomOccupancyOptions {
  studyProgramLabel: string;
  semester: number;
  academicYear: string;
  /** School hours a room can host per week — the utilization denominator. */
  weeklyCapacityHours: number;
  locale?: TimetablePdfLocale;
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
          ...(options.locale != null ? { locale: options.locale } : {}),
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

  async renderRoomOccupancy(rooms: RoomOccupancyRoom[], options: RenderRoomOccupancyOptions): Promise<Uint8Array> {
    if (!this.isEnabled()) throw new Error("PDF service not configured");
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/pdf/room-occupancy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          studyProgramLabel: options.studyProgramLabel,
          academicYear: options.academicYear,
          semester: options.semester,
          weeklyCapacityHours: options.weeklyCapacityHours,
          ...(options.locale != null ? { locale: options.locale } : {}),
          // `roomId` is internal; the report only needs what it prints.
          rooms: rooms.map(({ name, roomType, capacity, sessions }) => ({ name, roomType, capacity, sessions })),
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
